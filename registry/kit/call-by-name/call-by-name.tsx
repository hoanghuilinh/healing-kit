"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { Popover } from "@base-ui/react/popover";

import { cn } from "@/lib/utils";

export interface Person {
  id: string;
  name: string;
  /** Tells two people with the same name apart, such as a team or a job. */
  note?: string;
  image?: string;
  /** Marks the person in the list and in the text. Left out, the id decides. */
  color?: string;
}

/** What someone wrote, and who is called where in it. Plain enough to keep in a database. */
export interface Called {
  text: string;
  mentions: { id: string; start: number; end: number }[];
}

export interface CallByNameProps extends Omit<React.ComponentProps<"textarea">, "value" | "defaultValue"> {
  people: Person[];
  value?: Called;
  defaultValue?: Called;
  onValueChange?: (value: Called) => void;
  /** The sign that brings up the list. */
  sign?: string;
}

const COLORS = ["#d9623a", "#2f8f78", "#4f74d9", "#b4508e", "#b98412", "#6b7785"];
const colorOf = (person: Pick<Person, "id" | "color">) => person.color ?? COLORS[[...person.id].reduce((sum, letter) => sum * 7 + letter.charCodeAt(0), 0) % COLORS.length];

/** Small letters without accents, so "hanh" finds Hạnh. */
const plain = (text: string) => text.toLowerCase().replaceAll("đ", "d").normalize("NFD").replace(/\p{M}/gu, "");
const letter = /[\p{L}\p{N}]/u;

/** Shows what someone wrote, with the names marked. For a comment that has been sent. */
export function CalledText({ value: { text, mentions }, people }: { value: Called; people: Person[] }) {
  return [...mentions, undefined].map((one, i) => (
    <React.Fragment key={i}>
      {text.slice(mentions[i - 1]?.end ?? 0, one?.start)}
      {one && (
        <span className="rounded-[0.25em] box-decoration-clone shadow-[0_0_0_0.1em_var(--mark)]" style={{ "--mark": `color-mix(in oklab, ${colorOf(people.find(({ id }) => id === one.id) ?? one)} 28%, transparent)`, background: "var(--mark)" } as React.CSSProperties}>
          {text.slice(one.start, one.end)}
        </span>
      )}
    </React.Fragment>
  ));
}

export function Face({ person, className }: { person: Person; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center overflow-clip rounded-full text-sm font-semibold", className)} style={{ background: `color-mix(in oklab, ${colorOf(person)} 28%, var(--background))` }}>
      {person.image ? <img src={person.image} alt="" className="size-full object-cover" /> : person.name[0]}
    </span>
  );
}

/** Works out where everyone is after the text has changed. A name somebody typed into is not a name any more. */
function follow(old: Called, text: string, caret: number, people: Person[], sign: string): Called {
  let head = 0;
  while (head < Math.min(old.text.length, caret) && old.text[head] === text[head]) head++;
  let tail = text.length - caret;
  // The caret sits right behind the change. If it does not, look for the end of it from the other side.
  if (tail > old.text.length - head || old.text.slice(old.text.length - tail) !== text.slice(caret)) for (tail = 0; tail < Math.min(old.text.length, text.length) - head && old.text.at(-1 - tail) === text.at(-1 - tail); ) tail++;
  const [cut, shift] = [old.text.length - tail, text.length - old.text.length];
  const mentions = old.mentions.flatMap((one) => (one.end <= head ? [one] : one.start >= cut ? [{ ...one, start: one.start + shift, end: one.end + shift }] : []));

  // Names that arrive whole count as well: pasted, brought back by undo, or typed out to the end.
  if (shift !== 1 || !letter.test(text[caret - 1])) {
    const names = people.toSorted((a, b) => b.name.length - a.name.length);
    for (let at = text.indexOf(sign); at >= 0; at = text.indexOf(sign, at + 1)) {
      if (at > text.length - tail || mentions.some((one) => at >= one.start && at < one.end) || letter.test(text[at - 1] ?? "")) continue;
      const who = names.find(({ name }) => text.startsWith(name, at + sign.length) && !letter.test(text[at + sign.length + name.length] ?? ""));
      const end = at + sign.length + (who?.name.length ?? 0);
      if (who && end >= head) mentions.push({ id: who.id, start: at, end });
    }
    mentions.sort((a, b) => a.start - b.start);
  }
  return { text, mentions };
}

/** A text field where you call people by name. Type @, pick someone, and the name stays in one piece. */
export function CallByName({ people, value, defaultValue = { text: "", mentions: [] }, onValueChange, sign = "@", className, ref, onKeyDown, onSelect, onBlur, ...props }: CallByNameProps) {
  const area = React.useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(ref, () => area.current!);
  const spot = React.useRef<HTMLSpanElement>(null);
  const [own, setOwn] = React.useState(defaultValue);
  const now = value ?? own;
  const [caret, setCaret] = React.useState(-1);
  const [at, setAt] = React.useState(0);
  /** Where someone pressed Escape, so the list stays away from that one. */
  const [shut, setShut] = React.useState(-1);
  const last = React.useRef(0);
  const id = React.useId();

  // The sign has to start a word, or every e-mail address would bring up the list.
  const from = caret < 0 ? -1 : now.text.lastIndexOf(sign, caret - 1);
  const query = from < 0 ? "" : plain(now.text.slice(from + sign.length, caret));
  const asking = from >= 0 && from !== shut && !letter.test(now.text[from - 1] ?? "") && !/\n|^\s| .* /.test(query) && !now.mentions.some((one) => one.start === from);
  const hits = asking ? people.filter(({ name }) => plain(name).startsWith(query) || plain(name).split(/[\s-]+/).some((word) => word.startsWith(query))) : [];
  const open = asking && (hits.length > 0 || !query.includes(" "));
  const chosen = hits[Math.min(at, hits.length - 1)];

  const keep = (next: Called) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const change = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { value: text, selectionEnd } = event.target;
    let next = follow(now, text, selectionEnd, people, sign);
    // Keyboards on phones take one letter off the end. The rest of the name goes with it.
    const broken = text.length === now.text.length - 1 && now.mentions.find((one) => one.end === selectionEnd + 1 && one.start < selectionEnd);
    if (broken) {
      const rest = text.slice(0, broken.start) + text.slice(selectionEnd);
      next = follow(now, rest, broken.start, people, sign);
    }
    flushSync(() => {
      keep(next);
      setCaret(broken ? broken.start : selectionEnd);
      setAt(0);
      // Once that sign is gone, a new one in its place may ask again.
      if (!text.startsWith(sign, shut)) setShut(-1);
    });
    if (broken) area.current!.setSelectionRange(broken.start, broken.start);
  };
  /** Changes the text the way typing would, so undo knows about it. */
  const write = (start: number, end: number, text: string) => {
    const field = area.current!;
    field.focus();
    field.setSelectionRange(start, end);
    if (text ? document.execCommand("insertText", false, text) : document.execCommand("delete")) return;
    field.setRangeText(text, start, end, "end");
    keep(follow(now, field.value, start + text.length, people, sign));
    setCaret(start + text.length);
  };
  const call = (person: Person) => {
    const next = now.text[caret];
    write(from, caret, `${sign}${person.name}${next && /[\s.,!?;:)]/.test(next) ? "" : " "}`);
  };

  const keys = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (open) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step && hits.length) setAt((Math.min(at, hits.length - 1) + step + hits.length) % hits.length);
      else if ((event.key === "Enter" || event.key === "Tab") && chosen && !event.shiftKey) call(chosen);
      else if (event.key === "Escape") setShut(from);
      else return onKeyDown?.(event);
      event.preventDefault();
      return event.stopPropagation();
    }
    const { selectionStart, selectionEnd } = event.currentTarget;
    const whole = selectionStart === selectionEnd && now.mentions.find((one) => (event.key === "Backspace" ? one.end === selectionEnd : event.key === "Delete" && one.start === selectionEnd));
    if (whole && !event.metaKey) {
      event.preventDefault();
      write(whole.start, whole.end, "");
    }
    onKeyDown?.(event);
  };
  const moved = (event: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const field = event.currentTarget;
    let to = field.selectionEnd;
    // Nobody can stand inside a name. The caret goes over it, or to the nearer end.
    const inside = field.selectionStart === to && now.mentions.find((one) => one.start < to && to < one.end);
    if (inside) {
      const { start, end } = inside;
      to = last.current <= start ? end : last.current >= end ? start : to - start < end - to ? start : end;
      field.setSelectionRange(to, to);
    }
    last.current = to;
    setCaret(field.selectionStart === field.selectionEnd ? to : -1);
    onSelect?.(event);
  };

  const type = "col-start-1 row-start-1 min-h-24 w-full whitespace-pre-wrap break-words p-4 text-base leading-7";
  return (
    <div className={cn("relative grid rounded-2xl border bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30", className)}>
      {/* The same words lie behind the field. They carry the colors, and say where the sign is. */}
      <div aria-hidden className={cn(type, "pointer-events-none text-transparent")}>
        {open && <span className="absolute inset-0 overflow-clip p-4 break-words whitespace-pre-wrap">{now.text.slice(0, from)}<span ref={spot}>{now.text.slice(from, caret)}</span></span>}
        <CalledText value={now} people={people} />
        {"\u200b"}
      </div>
      <textarea
        ref={area}
        rows={1}
        value={now.text}
        onChange={change}
        onKeyDown={keys}
        onSelect={moved}
        onBlur={(event) => {
          setCaret(-1);
          onBlur?.(event);
        }}
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-controls={open ? `${id}list` : undefined}
        aria-activedescendant={open && chosen ? `${id}${chosen.id}` : undefined}
        className={cn(type, "relative resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted-foreground")}
        {...props}
      />
      <Popover.Root open={open} onOpenChange={(next) => !next && setShut(from)}>
        <Popover.Portal>
          <Popover.Positioner anchor={spot} align="start" sideOffset={8} alignOffset={-12} collisionPadding={12} collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "none" }} className="z-50">
            <Popover.Popup role="presentation" initialFocus={false} finalFocus={false} className="w-68 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) rounded-2xl border bg-popover text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-120 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
              <ul id={`${id}list`} role="listbox" aria-label="People" className="max-h-[min(16.5rem,var(--available-height))] overflow-y-auto overscroll-contain p-1.5">
                {hits.map((person, i) => (
                  <li
                    key={person.id}
                    id={`${id}${person.id}`}
                    role="option"
                    aria-selected={person === chosen}
                    ref={(node) => void (person === chosen && node?.scrollIntoView({ block: "nearest" }))}
                    onPointerMove={() => at !== i && setAt(i)}
                    // The field keeps the caret while someone picks with the mouse.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => call(person)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 aria-selected:bg-accent"
                  >
                    <Face person={person} />
                    <span className="min-w-0">
                      <span className="block truncate leading-5 font-medium">{person.name}</span>
                      {person.note && <span className="block truncate text-sm leading-5 text-secondary-foreground/75">{person.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              {!hits.length && <p className="px-4 pt-1.5 pb-3.5 text-sm text-muted-foreground">Nobody here goes by that name.</p>}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <span role="status" className="sr-only">
        {open && (hits.length ? `${hits.length} ${hits.length === 1 ? "person" : "people"}. ${chosen?.name}` : "Nobody by that name")}
      </span>
    </div>
  );
}
