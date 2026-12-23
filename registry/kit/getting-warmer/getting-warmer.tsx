"use client";

import * as React from "react";
import { XmarkIcon } from "@healing-icons/react";
import { FlameIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface WarmItem {
  id: string;
  title: string;
  /** Everything somebody could know about it: "chicken", "one pot". */
  tags: string[];
  /** Shown at the end of its row. */
  note?: string;
}

export interface GettingWarmerProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  /** Everything there is to find. */
  items: WarmItem[];
  /** The question above the field. */
  label: React.ReactNode;
  placeholder?: string;
  /** What is in the field to begin with. */
  defaultValue?: string;
  /** Called with the one they were looking for. */
  onPick?: (item: WarmItem) => void;
  /** How many results it shows at most. */
  rows?: number;
  /** How many next words it offers at most. */
  hints?: number;
  /** Words that say nothing about what somebody is looking for. */
  skip?: string[];
  /** What it says about how many are left. The warmth goes from 0, all of them, to 1, a single one. */
  say?: (left: number, warmth: number) => string;
}

const SKIP = ["a", "an", "and", "the", "with", "for", "of", "in", "to", "or", "i", "want", "some", "something", "please"];

const count = (left: number, warmth: number) => {
  if (left === 1) return "Found it";
  if (!warmth) return `${left} to choose from`;
  return `${left} left${warmth > 0.62 ? ", almost there" : warmth > 0.4 ? ", getting warmer" : ""}`;
};

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** How many letters are wrong, missing, extra or swapped. */
function distance(a: string, b: string) {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1);
    }
    rows.push(row);
  }
  return rows[a.length][b.length];
}

/** Every word somebody could use, and the things it stands for. */
function list(items: WarmItem[], skip: Set<string>) {
  const words = new Map<string, Set<number>>();
  const add = (word: string, i: number) => words.set(word, (words.get(word) ?? new Set()).add(i));
  items.forEach((item, i) => {
    item.tags.forEach((tag) => add(plain(tag), i));
    plain(item.title)
      .split(" ")
      .forEach((word) => !skip.has(word) && add(word, i));
  });
  return words;
}

type Words = ReturnType<typeof list>;
type Term = { text: string; keys: string[]; hits: Set<number>; misspelled: boolean };

function find(text: string, words: Words): Term {
  let keys = [...words.keys()].filter((key) => key.startsWith(text));
  let misspelled = false;
  if (!keys.length && text.length > 3) {
    const slack = text.length > 6 ? 2 : 1;
    const far = [...words.keys()].map((key) => ({ key, off: Math.min(distance(text, key), distance(text, key.slice(0, text.length))) }));
    const best = Math.min(...far.map((one) => one.off));
    if (best <= slack) keys = far.filter((one) => one.off === best).map((one) => one.key);
    misspelled = keys.length > 0;
  }
  return { text, keys, misspelled, hits: new Set(keys.flatMap((key) => [...(words.get(key) ?? [])])) };
}

/** Takes the sentence apart. "One pot" is one thing, not two. */
function read(query: string, words: Words, skip: Set<string>) {
  const said = plain(query).split(" ").filter(Boolean);
  const terms: Term[] = [];
  for (let at = 0; at < said.length; ) {
    let size = Math.min(4, said.length - at);
    const phrase = () => said.slice(at, at + size).join(" ");
    const unfinished = () => at + size === said.length && [...words.keys()].some((key) => key.startsWith(phrase()));
    while (size > 1 && !words.has(phrase()) && !unfinished()) size--;
    const text = phrase();
    at += size;
    if (!skip.has(text)) terms.push(find(text, words));
  }
  return terms;
}

const fits = (terms: Term[], i: number) => terms.every((term) => term.hits.has(i));

/** The words to leave out so that something is left again: as few of them as possible. */
function ways(terms: Term[], size: number) {
  const left = (kept: Term[]) => Array.from({ length: size }, (_, i) => i).filter((i) => fits(kept, i)).length;
  const sets = Array.from({ length: 2 ** Math.min(terms.length, 8) - 1 }, (_, i) => terms.filter((_, bit) => (i + 1) & (1 << bit)));
  const found = sets.map((drop) => ({ drop, left: left(terms.filter((term) => !drop.includes(term))) })).filter((way) => way.left);
  const least = Math.min(...found.map((way) => way.drop.length));
  return found
    .filter((way) => way.drop.length === least)
    .toSorted((a, b) => b.left - a.left)
    .slice(0, 3);
}

/** Cool when there are many, glowing when there are few. */
const glow = (warmth: number) => (warmth < 0.5 ? `color-mix(in oklab, #dd9a2a ${Math.round(warmth * 200)}%, #7e909b)` : `color-mix(in oklab, #df4427 ${Math.round(warmth * 200 - 100)}%, #dd9a2a)`);

/** A search field that cannot run into a dead end, underlined by everything there is to find. */
export function GettingWarmer({ items, label, placeholder, defaultValue = "", onPick, rows = 5, hints = 6, skip = SKIP, say = count, className, ...props }: GettingWarmerProps) {
  const id = React.useId();
  const field = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState(defaultValue);
  const [active, setActive] = React.useState(0);
  const [tried, setTried] = React.useState<number[] | null>(null);

  const idle = React.useMemo(() => new Set(skip.map(plain)), [skip]);
  const words = React.useMemo(() => list(items, idle), [items, idle]);
  const terms = React.useMemo(() => read(query, words, idle), [query, words, idle]);
  const near = items.map((_, i) => terms.filter((term) => term.hits.has(i)).length);
  const titled = (i: number) => terms.filter((term) => plain(items[i].title).split(" ").some((word) => term.keys.includes(word))).length;
  const found = near.flatMap((hits, i) => (hits === terms.length ? [i] : [])).toSorted((a, b) => titled(b) - titled(a));
  const total = Math.max(2, items.length);
  const warm = (left: number) => 1 - Math.log(Math.max(1, left)) / Math.log(total);

  // The word that splits what is left best is the one worth asking for.
  const next = React.useMemo(() => {
    const left = items.map((item, i) => ({ item, i })).filter(({ i }) => fits(terms, i));
    const used = new Set(terms.flatMap((term) => term.keys));
    const tags = new Map<string, { tag: string; hits: number[] }>();
    left.forEach(({ item, i }) => item.tags.forEach((tag) => !used.has(plain(tag)) && tags.set(tag, { tag, hits: [...(tags.get(tag)?.hits ?? []), i] })));
    const off = (hits: number[]) => Math.abs(hits.length / left.length - 0.45);
    const picked: { tag: string; hits: number[] }[] = [];
    for (const one of [...tags.values()].filter(({ hits }) => hits.length < left.length).toSorted((a, b) => off(a.hits) - off(b.hits)))
      if (picked.length < hints && !picked.some((other) => String(other.hits) === String(one.hits))) picked.push(one);
    return picked;
  }, [items, terms, hints]);

  const outs = found.length ? [] : ways(terms, items.length);
  const clash = terms.flatMap((a, i) => terms.slice(i + 1).flatMap((b) => (a.hits.size && b.hits.size && ![...a.hits].some((hit) => b.hits.has(hit)) ? [[a, b]] : [])))[0];
  const unknown = terms.find((term) => !term.hits.size);
  const shown = found.slice(0, rows);
  const size = found.length ? shown.length : Math.max(1, outs.length);
  const at = Math.min(active, size - 1);
  const corrected = terms.filter((term) => term.misspelled);

  const write = (text: string) => {
    setQuery(text);
    setActive(0);
    setTried(null);
  };
  const add = (tag: string) => {
    write(`${query.trim()} ${tag} `.trimStart());
    field.current?.focus();
  };
  const choose = (i: number) => {
    if (found.length) return onPick?.(items[shown[i]]);
    const gone = outs[i]?.drop ?? terms;
    write(
      terms
        .filter((term) => !gone.includes(term))
        .map((term) => `${term.text} `)
        .join(""),
    );
    field.current?.focus();
  };
  const keys = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) setActive((at + step + size) % size);
    else if (event.key === "Enter") choose(at);
    else if (event.key === "Escape" && query) write("");
    else return;
    event.preventDefault();
  };

  // With a great many things, one line stands for a few of them.
  const per = Math.ceil(items.length / 90);
  const lit = tried ? new Set(tried) : null;
  const heat = warm(lit ? lit.size : found.length);
  const lines = Array.from({ length: Math.ceil(items.length / per) }, (_, line) => {
    const mine = items.slice(line * per, (line + 1) * per).map((_, i) => line * per + i);
    const full = mine.some((i) => (lit ? lit.has(i) : near[i] === terms.length));
    const part = Math.max(...mine.map((i) => near[i])) / Math.max(1, terms.length);
    const here = !lit && found.length > 0 && mine.includes(shown[at]);
    if (!terms.length && !lit) return { height: 12, backgroundColor: "color-mix(in oklab, currentColor 30%, transparent)" };
    return full ? { height: Math.round(13 + heat * 14) + (here ? 9 : 0), backgroundColor: glow(heat) } : { height: 3 + Math.round((lit ? 0 : part) * 9), backgroundColor: "color-mix(in oklab, currentColor 20%, transparent)" };
  });

  const quote = (term?: Term) => <b className="font-semibold">{term?.text}</b>;
  const known = new Set(terms.flatMap((term) => term.keys));

  return (
    <div className={cn("@container w-full text-foreground", className)} {...props}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <div className="group/field relative mt-1">
        <input
          ref={field}
          id={id}
          role="combobox"
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={`${id}-${at}`}
          aria-autocomplete="list"
          aria-describedby={`${id}-left`}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={placeholder}
          value={query}
          onChange={(event) => write(event.target.value)}
          onKeyDown={keys}
          style={{ caretColor: glow(Math.max(0.5, warm(found.length))) }}
          className="h-16 w-full bg-transparent pr-12 text-2xl font-semibold tracking-tight outline-none placeholder:font-normal placeholder:text-muted-foreground @lg:h-18 @lg:text-4xl"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => {
              write("");
              field.current?.focus();
            }}
            className="absolute top-2.5 -right-2 grid size-11 place-items-center rounded-full @lg:top-3.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <XmarkIcon aria-hidden className="size-5" />
          </button>
        )}
        <div aria-hidden className="flex h-9.5 items-end justify-between border-b border-foreground/20 transition-colors group-focus-within/field:border-foreground">
          {lines.map((style, i) => (
            <span key={i} style={{ ...style, transitionDelay: `${i * 5}ms` }} className="w-1 max-w-[70%] rounded-t-full transition-[height,background-color] duration-300 ease-out motion-reduce:transition-none" />
          ))}
        </div>
      </div>
      <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span id={`${id}-left`} role="status" className="font-medium">
          <FlameIcon
            aria-hidden
            style={{ color: found.length && terms.length ? glow(warm(found.length)) : "color-mix(in oklab, currentColor 30%, transparent)" }}
            className="mr-1.5 inline size-4 align-[-0.15em] transition-colors duration-300 motion-reduce:transition-none"
          />
          {found.length ? (
            say(found.length, terms.length ? warm(found.length) : 0)
          ) : unknown ? (
            <>Nothing here knows {quote(unknown)}</>
          ) : clash ? (
            <>
              Nothing is both {quote(clash[0])} and {quote(clash[1])}
            </>
          ) : (
            "Nothing is all of that"
          )}
        </span>
        {corrected.length > 0 && (
          <span className="text-muted-foreground">
            Read as <b className="font-medium text-foreground">{corrected.map((term) => term.keys[0]).join(", ")}</b>
          </span>
        )}
      </p>
      <div role="group" aria-label="Next word" className="-mx-1 mt-2 flex h-11 items-center gap-1.5 overflow-x-auto pr-6 pl-1 [mask-image:linear-gradient(to_right,#000_calc(100%-1.5rem),transparent)] [scrollbar-width:none]">
        {next.map(({ tag, hits }) => (
          <button
            key={tag}
            type="button"
            onClick={() => add(tag)}
            // Moving, not entering: after a click another word may slip under the pointer.
            onPointerMove={() => setTried(hits)}
            onPointerLeave={() => setTried(null)}
            onFocus={() => setTried(hits)}
            onBlur={() => setTried(null)}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border px-3 text-sm outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {tag} <span className="text-muted-foreground">{hits.length}</span>
          </button>
        ))}
      </div>
      <ul id={`${id}-list`} role="listbox" aria-label="Results" style={{ minHeight: `${rows * 4}rem` }} className="mt-2 border-t border-border pt-2">
        {found.length
          ? shown.map((i, row) => (
              <li
                key={items[i].id}
                id={`${id}-${row}`}
                role="option"
                aria-selected={row === at}
                onPointerMove={() => setActive(row)}
                onClick={() => choose(row)}
                className="-mx-3 flex h-15.5 cursor-pointer items-center gap-4 rounded-xl px-3 transition-[opacity,translate] duration-300 aria-selected:bg-muted motion-reduce:transition-none starting:translate-y-1 starting:opacity-0"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{items[i].title}</span>
                  <span className="block truncate text-sm text-foreground/65">
                    {items[i].tags.map((tag, n) => (
                      <React.Fragment key={tag}>
                        {n > 0 && ", "}
                        <span className={cn(known.has(plain(tag)) && "font-medium text-foreground")}>{tag}</span>
                      </React.Fragment>
                    ))}
                  </span>
                </span>
                {items[i].note && <span className="text-sm text-foreground/65">{items[i].note}</span>}
              </li>
            ))
          : (outs.length ? outs : [{ drop: terms, left: items.length }]).map((way, row) => (
              <li
                key={way.drop.map((term) => term.text).join()}
                id={`${id}-${row}`}
                role="option"
                aria-selected={row === at}
                onPointerMove={() => setActive(row)}
                onClick={() => choose(row)}
                className="-mx-3 flex h-15.5 cursor-pointer items-center justify-between gap-4 rounded-xl px-3 aria-selected:bg-muted"
              >
                <span className="min-w-0 truncate">
                  Without{" "}
                  {way.drop.map((term, n) => (
                    <React.Fragment key={term.text}>
                      {n > 0 && " and "}
                      {quote(term)}
                    </React.Fragment>
                  ))}
                </span>
                <span className="shrink-0 text-sm text-foreground/65">{way.left} left</span>
              </li>
            ))}
      </ul>
    </div>
  );
}
