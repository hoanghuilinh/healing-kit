"use client";

import * as React from "react";
import { MagnifierIcon, ReturnKeyIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface CommandBarItem {
  id: string;
  label: string;
  /** Quiet text at the end of the row. */
  hint?: string;
  icon?: React.ReactNode;
  /** Items with the same group sit under one heading. */
  group?: string;
  /** Other words people may type for it. */
  keywords?: string[];
}

export interface CommandBarProps extends Omit<React.ComponentProps<"div">, "onSelect" | "children"> {
  items: CommandBarItem[];
  onSelect?: (item: CommandBarItem) => void;
  placeholder?: string;
  /** Shown when nothing matches. Gets what was typed. */
  empty?: (query: string) => React.ReactNode;
  /** Most rows visible before the list scrolls. */
  rows?: number;
  autoFocus?: boolean;
}

// "Ðà Nẵng" and "da nang" are the same thing to someone in a hurry.
const plain = (text: string) => Array.from(text, (char) => char.normalize("NFD")[0].replace(/[đð]/i, "d").toLowerCase()).join("");

/** Finds the letters of the query in order, and likes them at the start of words and next to each other. */
function match(query: string, text: string): { score: number; hits: number[] } | null {
  const from = plain(text);
  const want = plain(query).replace(/\s+/g, "");
  const whole = from.indexOf(plain(query).trim());
  if (whole >= 0) {
    const start = whole === 0 || from[whole - 1] === " ";
    return { score: (start ? 200 : 100) - whole - text.length * 0.1, hits: Array.from({ length: plain(query).trim().length }, (_, i) => whole + i) };
  }
  const hits: number[] = [];
  let score = 0;
  for (const char of want) {
    const last = hits.at(-1) ?? -1;
    let at = from.indexOf(char, last + 1);
    const word = from.indexOf(` ${char}`, last + 1);
    if (at !== last + 1 && word >= 0) at = word + 1;
    if (at < 0) return null;
    score += at === 0 ? 14 : at === last + 1 ? 6 : from[at - 1] === " " ? 8 : -2;
    hits.push(at);
  }
  return score > want.length * 2 ? { score, hits } : null;
}

/** Search that forgives: skipped letters, initials and missing accents all find the right row. */
export function CommandBar({ items, onSelect, placeholder = "Search or type a command", empty, rows = 7, autoFocus, className, "aria-label": label = "Commands", ...props }: CommandBarProps) {
  const id = React.useId();
  const list = React.useRef<HTMLDivElement>(null);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);

  const found = React.useMemo(() => {
    if (!query.trim()) return items.map((item) => ({ item, hits: [] as number[], score: 0 }));
    return items
      .flatMap((item) => {
        const own = match(query, item.label);
        const other = Math.max(0, ...(item.keywords ?? []).map((word) => (match(query, word)?.score ?? 0) * 0.8));
        return own || other ? [{ item, hits: own?.hits ?? [], score: Math.max(own?.score ?? 0, other) }] : [];
      })
      .sort((a, b) => b.score - a.score);
  }, [items, query]);

  // Without a query rows keep their groups. With one, the best match comes first.
  const groups = query.trim() ? [["", found] as const] : [...new Set(items.map((item) => item.group ?? ""))].map((name) => [name, found.filter(({ item }) => (item.group ?? "") === name)] as const);
  const order = groups.flatMap(([, rows]) => rows);
  const at = Math.min(active, order.length - 1);

  const go = (next: number) => {
    const index = (next + order.length) % order.length;
    setActive(index);
    const row = list.current?.querySelector(`[data-index="${index}"]`);
    if (index === 0) list.current?.scrollTo({ top: 0 });
    else row?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className={cn("w-full overflow-hidden rounded-3xl border bg-popover text-popover-foreground shadow-xl", className)} {...props}>
      <div className="flex items-center gap-3 px-5">
        <MagnifierIcon size={20} className="shrink-0 text-muted-foreground" />
        <input
          role="combobox"
          aria-label={label}
          aria-expanded={order.length > 0}
          aria-controls={`${id}list`}
          aria-autocomplete="list"
          aria-activedescendant={order.length ? `${id}${at}` : undefined}
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          value={query}
          placeholder={placeholder}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            list.current?.scrollTo({ top: 0 });
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "ArrowDown") go(at + 1);
            else if (event.key === "ArrowUp") go(at - 1);
            else if (event.key === "Enter" && order[at]) onSelect?.(order[at].item);
            else if (event.key === "Escape" && query) setQuery("");
            else return;
            event.preventDefault();
          }}
          className="h-15 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div ref={list} id={`${id}list`} role="listbox" aria-label={label} className="relative scroll-py-2 overflow-y-auto overscroll-contain border-t p-2 empty:hidden" style={{ maxHeight: `${rows * 2.75 + 1}rem` }}>
        {order.length > 0 &&
          groups.map(([name, entries]) => (
            <div key={name} role={name ? "group" : undefined} aria-label={name || undefined}>
              {name && <p aria-hidden className="px-3 pt-3 pb-1.5 text-sm text-muted-foreground">{name}</p>}
              {entries.map((entry) => {
                const index = order.indexOf(entry);
                const { item, hits } = entry;
                const on = index === at;
                return (
                  <div
                    key={item.id}
                    id={`${id}${index}`}
                    role="option"
                    aria-selected={on}
                    data-index={index}
                    onPointerMove={() => on || setActive(index)}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => onSelect?.(item)}
                    className={cn("flex h-11 cursor-default items-center gap-3 rounded-xl px-3 text-sm", on && "bg-accent text-accent-foreground")}
                  >
                    <span className={cn("shrink-0", !on && "text-muted-foreground")}>{item.icon}</span>
                    <span className="truncate">
                      {Array.from(item.label.normalize("NFC")).map((char, i) => (hits.includes(i) ? <b key={i} className="font-bold underline decoration-2 underline-offset-3">{char}</b> : char))}
                    </span>
                    <span className="ml-auto shrink-0 pl-3 text-muted-foreground">{on ? <ReturnKeyIcon size={17} /> : item.hint}</span>
                  </div>
                );
              })}
            </div>
          ))}
      </div>
      {order.length === 0 && <div className="border-t px-5 py-6 text-sm text-muted-foreground">{empty?.(query) ?? <>Nothing matches “{query}”. Try fewer letters.</>}</div>}
      <p role="status" className="sr-only">
        {query && `${order.length} ${order.length === 1 ? "result" : "results"}`}
      </p>
    </div>
  );
}
