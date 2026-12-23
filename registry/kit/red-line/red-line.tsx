"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, Copy2Icon, UndoIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export type RedLineView = "changes" | "before" | "after";

export interface RedLineProps extends Omit<React.ComponentProps<"section">, "children"> {
  before: string;
  after: string;
  /** Name of the file. */
  file?: string;
  /** Why something changed, by the number of its line in the new code. */
  notes?: Record<number, string>;
  /** Lines around a change that stay in sight. */
  around?: number;
  /** Lets people keep or undo each change. Without it this is only for reading. */
  review?: boolean;
  view?: RedLineView;
  defaultView?: RedLineView;
  onViewChange?: (view: RedLineView) => void;
  /** Called after every decision, with the code as it stands and how many changes are left to look at. */
  onReview?: (code: string, left: number) => void;
}

type Span = [from: number, to: number];
interface Line {
  id: number;
  kind: "same" | "out" | "in";
  text: string;
  /** Its number in the old code, or in the new code when it was not there before. */
  number: number;
  unit?: Unit;
  /** The parts of it that are different. */
  marks?: Span[];
}
/** Something to decide about. */
interface Unit {
  id: number;
  out: number;
  in: number;
  /** Lines in the new code that it is about. */
  from: number;
  to: number;
  /** The same lines, somewhere else: where they were and where they are now. */
  moved?: Span;
}

const weight = (text: string) => 1 + text.replace(/\s/g, "").length;
/** Which of a are in b too, in the same order: pairs of places. */
function common(a: string[], b: string[]) {
  const [head, tail]: Span[][] = [[], []];
  let [from, endA, endB] = [0, a.length, b.length];
  for (; from < endA && from < endB && a[from] === b[from]; from++) head.push([from, from]);
  while (endA > from && endB > from && a[endA - 1] === b[endB - 1]) tail.unshift([--endA, --endB]);
  const [n, m] = [endA - from, endB - from];
  const wide = m + 1;
  const best = new Uint32Array((n + 1) * wide);
  const worth = a.slice(from, endA).map(weight);
  const pair = (i: number, j: number) => (a[from + i] === b[from + j] ? best[(i + 1) * wide + j + 1] + worth[i] : -1);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i * wide + j] = Math.max(pair(i, j), best[(i + 1) * wide + j], best[i * wide + j + 1]);
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (pair(i, j) === best[i * wide + j]) head.push([from + i++, from + j++]);
    else if (best[(i + 1) * wide + j] >= best[i * wide + j + 1]) i++;
    else j++;
  }
  return [...head, ...tail];
}

const cut = (text: string) => text.match(/[\p{L}\p{N}_]+|\s+|[^\p{L}\p{N}_\s]/gu) ?? [];
/** How much two lines have in common, and which parts of each they do not. */
function between(a: string, b: string): { alike: number; marks: [Span[], Span[]] } {
  const [one, two] = [cut(a), cut(b)];
  const pairs = common(one, two);
  const same = pairs.reduce((sum, [i]) => sum + one[i].trim().length, 0);
  const marks = [one, two].map((parts, side) => {
    const kept = new Set(pairs.map((pair) => pair[side]));
    const spans: Span[] = [];
    let at = 0;
    parts.forEach((part, i) => {
      const last = spans.at(-1);
      // A space between two parts that are different belongs to them.
      if (!kept.has(i) || (part.trim() === "" && last?.[1] === at && i + 1 < parts.length && !kept.has(i + 1))) {
        if (last?.[1] === at) last[1] += part.length;
        else spans.push([at, at + part.length]);
      }
      at += part.length;
    });
    return spans;
  }) as [Span[], Span[]];
  return { alike: (2 * same) / (weight(a) + weight(b)), marks };
}

interface Piece {
  /** Where it starts in the old code and in the new code. */
  at: Span;
  many: number;
  size: number;
}
/** What is in both, wherever it is, the largest pieces first. */
function pieces(a: string[], b: string[]) {
  const [found, used]: [Piece[], Set<number>[]] = [[], [new Set(), new Set()]];
  const where = new Map<string, number[]>();
  const same = (i: number, j: number) => a[i] !== undefined && a[i] === b[j] && !used[0].has(i) && !used[1].has(j);
  // A piece starts with something to read, not with a blank line.
  const starts = (line: string) => weight(line) > 3;
  b.forEach((line, j) => starts(line) && where.set(line, [...(where.get(line) ?? []), j]));
  for (;;) {
    let top: Piece = { at: [0, 0], many: 0, size: 32 };
    for (let i = 0; i < a.length; i++)
      for (const j of where.get(a[i]) ?? []) {
        // It started earlier.
        if (i && starts(a[i - 1]) && same(i - 1, j - 1)) continue;
        let [many, size] = [0, 0];
        for (; same(i + many, j + many); many++) size += weight(a[i + many]);
        if (size > top.size || (size === top.size && Math.abs(i - j) < Math.abs(top.at[0] - top.at[1]))) top = { at: [i, j], many, size };
      }
    if (!top.many) return found.sort((x, y) => x.at[0] - y.at[0]);
    found.push(top);
    for (let k = 0; k < top.many; k++) used.forEach((lines, side) => lines.add(top.at[side] + k));
  }
}

function compare(before: string, after: string) {
  const [a, b] = [before, after].map((code) => code.replace(/\n$/, "").split("\n"));
  const units: Unit[] = [];
  const unit = (more: Partial<Unit>) => {
    const next: Unit = { id: 0, out: 0, in: 0, from: 0, to: 0, ...more };
    units.push(next);
    return next;
  };

  // The most that is still in the same order stays where it is. The other pieces have moved, and need not be read again.
  const found = pieces(a, b);
  const [sums, previous]: number[][] = [[], []];
  found.forEach((one, k) => {
    [sums[k], previous[k]] = [one.size, -1];
    for (let l = 0; l < k; l++) if (found[l].at[1] < one.at[1] && sums[l] + one.size > sums[k]) [sums[k], previous[k]] = [sums[l] + one.size, l];
  });
  const stay = new Set<number>();
  for (let k = sums.indexOf(Math.max(...sums)); k >= 0; k = previous[k]) stay.add(k);
  const moved = [new Map<number, Unit>(), new Map<number, Unit>()];
  found.forEach(({ at, many }, k) => {
    if (stay.has(k)) return;
    const move = unit({ moved: [at[0] + 1, at[1] + 1], out: many, in: many, from: at[1] + 1, to: at[1] + many });
    for (let n = 0; n < many; n++) moved.forEach((lines, side) => lines.set(at[side] + n, move));
  });

  const lines: Line[] = [];
  const add = (kind: Line["kind"], text: string, at: number, side = 0) => lines.push({ id: lines.length, kind, text, number: at + 1, unit: kind === "same" ? undefined : moved[side].get(at) });
  let [i, j] = [0, 0];
  const upTo = (x: number, y: number) => {
    for (; i < x; i++) add("out", a[i], i);
    for (; j < y; j++) add("in", b[j], j, 1);
  };
  const keep = (x: number, y: number) => {
    upTo(x, y);
    add("same", a[i], i++);
    j++;
  };
  for (const { at, many } of [...found.filter((_, k) => stay.has(k)), { at: [a.length, b.length], many: 0 }]) {
    // Between two pieces it goes line by line.
    const [left, right] = [i, j].map((from, side) => Array.from({ length: at[side] - from }, (_, k) => from + k).filter((k) => !moved[side].has(k)));
    for (const [x, y] of common(left.map((k) => a[k]), right.map((k) => b[k]))) keep(left[x], right[y]);
    upTo(at[0], at[1]);
    for (let k = 0; k < many; k++) keep(at[0] + k, at[1] + k);
  }

  // Everything else that changed without a line between it goes together.
  let next = 1;
  let change: Unit | undefined;
  let old: Line[] = [];
  for (const line of lines) {
    if (line.kind === "same" || line.unit) {
      change = undefined;
      old = [];
    } else {
      change ??= unit({ from: next, to: next });
      line.unit = change;
      change[line.kind]++;
      if (line.kind === "out") old.push(line);
      else {
        change.to = line.number;
        let top = { alike: 0.45, marks: undefined as [Span[], Span[]] | undefined, at: -1 };
        if (line.text.trim())
          old.forEach((one, at) => {
            const found = between(one.text, line.text);
            if (found.alike > top.alike) top = { ...found, at };
          });
        if (top.marks) {
          [old[top.at].marks, line.marks] = top.marks;
          // Lines keep their order, so the ones before it are out as well.
          old.splice(0, top.at + 1);
        }
      }
    }
    if (line.kind !== "out") next++;
  }
  return { lines, units: units.sort((x, y) => x.from - y.from).map((one, id) => Object.assign(one, { id })) };
}

const KEYWORDS = "async|await|break|case|class|const|continue|def|default|do|else|export|extends|finally|fn|for|from|function|if|import|in|interface|let|new|null|of|return|static|switch|this|throw|true|false|try|type|undefined|var|while|yield";
const PARTS = new RegExp(`(\\/\\/.*$|(?:^|\\s)#\\s.*$|\\/\\*.*?(?:\\*\\/|$)|^\\s*\\*.*$)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(${KEYWORDS})\\b|\\b(\\d[\\d_.]*)\\b|([A-Za-z_$][\\w$]*)(?=\\()`, "g");
const INK = ["text-foreground/65 italic", "text-[#07583e] dark:text-[#7fd6b0]", "text-[#7a2ea6] dark:text-[#cf9df2]", "text-[#8f3d0a] dark:text-[#f0a873]", "text-[#1a539f] dark:text-[#8fbdf7]"];

/** Enough color to read by, in most languages, and on top of that the parts that are different. */
function paint(text: string, marks: Span[] = [], tint = "") {
  const spans: { from: number; to: number; ink?: string }[] = [];
  let last = 0;
  for (const match of text.matchAll(PARTS)) {
    if (match.index > last) spans.push({ from: last, to: match.index });
    last = match.index + match[0].length;
    spans.push({ from: match.index, to: last, ink: INK[match.slice(1).findIndex((part) => part !== undefined)] });
  }
  if (last < text.length) spans.push({ from: last, to: text.length });
  const inks = (from: number, to: number) =>
    spans.flatMap((span) => {
      const [x, y] = [Math.max(from, span.from), Math.min(to, span.to)];
      return x < y ? [span.ink ? <span key={x} className={span.ink}>{text.slice(x, y)}</span> : text.slice(x, y)] : [];
    });
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const [from, to] of marks) {
    out.push(...inks(at, from), <span key={`m${from}`} className={cn("rounded-[3px] py-px", tint)}>{inks(from, to)}</span>);
    at = to;
  }
  return [...out, ...inks(at, text.length)];
}

const lines = (many: number) => `${many} line${many === 1 ? "" : "s"}`;
function summary({ out, in: added, moved }: Unit) {
  if (moved) return `${lines(added)} moved ${moved[0] < moved[1] ? "down" : "up"}, not changed`;
  if (!out) return `${lines(added)} added`;
  if (!added) return `${lines(out)} removed`;
  return out === added ? `${lines(added)} changed` : `${lines(out)} became ${added}`;
}

/** Folds away what it holds, and makes room again. */
function Fold({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div inert={!open} className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

const button = "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-disabled:pointer-events-none aria-disabled:opacity-40";
const quiet = cn(button, "text-foreground/75 hover:bg-foreground/8 hover:text-foreground");

/** Reads what changed in a file, one change at a time, and lets you keep it or undo it. */
export function RedLine({ before, after, file, notes, around = 2, review = true, view, defaultView = "changes", onViewChange, onReview, className, ...props }: RedLineProps) {
  const { lines: all, units } = React.useMemo(() => compare(before, after), [before, after]);
  const [own, setOwn] = React.useState<RedLineView>(defaultView);
  const [kept, setKept] = React.useState<Record<number, boolean>>({});
  const [opened, setOpened] = React.useState<Record<number, boolean>>({});
  const [now, setNow] = React.useState(0);
  const [copied, setCopied] = React.useState(false);
  const page = React.useRef<HTMLDivElement>(null);
  const go = React.useRef<string>(null);
  const id = React.useId();
  const shown = view ?? own;
  const marked = shown === "changes";
  const left = units.filter((unit) => kept[unit.id] === undefined).length;

  const codeWith = (which: Record<number, boolean>) => all.filter(({ kind, unit }) => kind === "same" || (kind === "in") === (which[unit!.id] ?? true)).map((line) => line.text).join("\n") + (/\n$/.test(after) ? "\n" : "");
  const decide = (which: Record<number, boolean>) => {
    const next = { ...kept, ...which };
    setKept(next);
    onReview?.(codeWith(next), units.filter((unit) => next[unit.id] === undefined).length);
    return next;
  };
  const visit = (at: number, focus?: string) => {
    setNow(at);
    if (shown !== "changes") {
      setOwn("changes");
      onViewChange?.("changes");
    }
    go.current = focus ? `[data-unit="${at}"] ${focus}` : `[data-unit="${at}"]`;
  };
  React.useEffect(() => {
    if (!go.current) return;
    const node = page.current?.querySelector<HTMLElement>(go.current);
    go.current = null;
    node?.focus({ preventScroll: true });
    node?.closest("[data-unit]")?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  });
  React.useEffect(() => {
    if (!copied) return;
    const wait = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(wait);
  }, [copied]);

  // Lines that belong together, in the order they are read.
  const blocks: Line[][] = [];
  for (const line of all) {
    const last = blocks.at(-1);
    if (last && last[0].unit === line.unit) last.push(line);
    else blocks.push([line]);
  }
  const numbers = new Map<number, number>();
  let count = 0;
  for (const line of all) if (line.kind === "same" || (line.kind === "in") === (kept[line.unit!.id] ?? true)) numbers.set(line.id, ++count);

  const row = (line: Line, folded = false) => {
    const { kind, unit } = line;
    const choice = unit && kept[unit.id];
    const stands = kind === "same" || (kind === "in") === (choice ?? true);
    // What moved is only shown where it is now, so that nobody reads it twice.
    const open = !folded && (marked ? stands || (choice === undefined && !unit!.moved) : shown === "before" ? kind !== "in" : stands);
    const colored = marked && kind !== "same" && choice === undefined;
    const deep = 2 + line.text.length - line.text.trimStart().length;
    const Tag = kind === "out" ? "del" : kind === "in" ? "ins" : "div";
    return (
      <Fold key={line.id} open={open}>
        <Tag className={cn("flex font-mono text-[13px] leading-6 no-underline transition-colors duration-300", colored && (unit!.moved ? "bg-sky-500/10 dark:bg-sky-400/12" : kind === "in" ? "bg-emerald-500/12 dark:bg-emerald-400/12" : "bg-red-500/10 dark:bg-red-400/14"))}>
          <span aria-hidden className={cn("w-11 shrink-0 pr-2 text-right text-foreground/60 tabular-nums select-none", kind === "out" && !stands && marked && "text-foreground/60")}>
            {shown === "before" ? line.number : (numbers.get(line.id) ?? "")}
          </span>
          <span aria-hidden className={cn("w-5 shrink-0 text-center text-foreground/80 select-none", !colored && "opacity-0")}>
            {unit?.moved ? "›" : kind === "in" ? "+" : "−"}
          </span>
          <code className="min-w-0 flex-1 pr-4 [overflow-wrap:anywhere] whitespace-pre-wrap" style={{ paddingLeft: `${deep}ch`, textIndent: `-${deep}ch` }}>
            {paint(line.text, colored && !unit!.moved ? line.marks : undefined, kind === "in" ? "bg-emerald-500/30 dark:bg-emerald-400/30" : "bg-red-500/25 dark:bg-red-400/35")}
            {"\n"}
          </code>
        </Tag>
      </Fold>
    );
  };

  const added = units.reduce((sum, unit) => sum + (unit.moved ? 0 : unit.in), 0);
  const removed = units.reduce((sum, unit) => sum + (unit.moved ? 0 : unit.out), 0);
  const moved = units.reduce((sum, unit) => sum + (unit.moved ? unit.in : 0), 0);
  return (
    <section aria-label={file ? `Changes in ${file}` : "Changes"} className={cn("@container flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs", className)} {...props}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b py-2 pr-2 pl-4">
        <p className="flex min-w-0 flex-1 items-baseline gap-3 text-sm">
          <span className="truncate font-mono text-[13px] font-medium">{file}</span>
          <span className="flex shrink-0 gap-2 font-mono text-xs tabular-nums">
            <span className="text-emerald-700 dark:text-emerald-400">
              <span aria-hidden>+{added}</span>
              <span className="sr-only">{`${lines(added)} added,`}</span>
            </span>
            <span className="text-red-700 dark:text-red-400">
              <span aria-hidden>−{removed}</span>
              <span className="sr-only">{`${lines(removed)} removed`}</span>
            </span>
            {moved > 0 && <span className="text-sky-700 dark:text-sky-400">{moved} moved</span>}
          </span>
        </p>
        <fieldset className="flex shrink-0 rounded-lg bg-muted p-0.5 @max-md:w-full">
          <legend className="sr-only">Show</legend>
          {(["changes", "before", "after"] as const).map((one) => (
            <label key={one} className="relative flex h-8 flex-1 cursor-pointer items-center justify-center rounded-md px-3 text-xs font-medium text-foreground/75 capitalize transition-colors hover:text-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-xs has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 dark:has-checked:bg-foreground/12">
              <input
                type="radio"
                name={id}
                className="absolute inset-0 cursor-pointer appearance-none outline-none"
                checked={shown === one}
                onChange={() => {
                  setOwn(one);
                  onViewChange?.(one);
                }}
              />
              {one}
            </label>
          ))}
        </fieldset>
      </div>

      <div ref={page} tabIndex={0} role="group" aria-label="Code" className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1.5 outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring">
        {blocks.map((block, at) => {
          const [{ unit, id: key, kind }] = block;
          if (!unit) {
            const [first, end] = [at === 0 ? 0 : around, block.length - (at === blocks.length - 1 ? 0 : around)];
            // One hidden line would only be replaced by the line that says so.
            const hide = marked && !opened[key] && end - first > 1;
            const hidden = block.slice(first, end);
            return (
              <React.Fragment key={key}>
                {block.slice(0, first).map((line) => row(line))}
                {end - first > 1 && (
                  <Fold open={hide}>
                    <button type="button" className="group/more flex w-full cursor-pointer items-center py-1 text-xs text-foreground/70 outline-none hover:text-foreground focus-visible:inset-ring-2 focus-visible:inset-ring-ring" onClick={() => setOpened((now) => ({ ...now, [key]: true }))}>
                      <span aria-hidden className="w-16 shrink-0 text-center tracking-widest">···</span>
                      <span className="underline-offset-4 group-hover/more:underline">{lines(hidden.length)} the same</span>
                    </button>
                  </Fold>
                )}
                {hidden.map((line) => row(line, hide))}
                {block.slice(Math.max(first, end)).map((line) => row(line))}
              </React.Fragment>
            );
          }
          const choice = kept[unit.id];
          const why = Object.entries(notes ?? {}).filter(([line]) => +line >= unit.from && +line <= unit.to);
          // What moved is in two places. It is decided where it is now.
          const away = unit.moved && kind === "out" ? unit.moved[1] : 0;
          const first = choice === undefined && now === unit.id;
          return (
            <div key={key} data-unit={away ? undefined : unit.id} role="group" aria-label={away ? `Moved to line ${away}` : `Change ${unit.id + 1} of ${units.length}`} className={cn("scroll-my-10 transition-[margin] duration-300 motion-reduce:transition-none", marked && "my-1.5")}>
              <Fold open={marked}>
                <div className={cn("flex items-start gap-1 border-y bg-muted/60 pr-1.5 pl-4 text-[13px] transition-colors duration-300", first && !away && "bg-muted")}>
                  <p className="min-w-0 flex-1 py-2 leading-5 text-pretty">
                    {away ? <span className="text-foreground/70">{choice === false ? `Back from line ${away}` : `${lines(unit.out)} moved to line ${away}`}</span> : why.length ? why.map(([line, text]) => <React.Fragment key={line}>{text} </React.Fragment>) : <span className="text-foreground/70">{summary(unit)}</span>}
                  </p>
                  {away ? (
                    <button type="button" className={cn(quiet, "my-0.5")} onClick={() => visit(unit.id)}>
                      Go there
                    </button>
                  ) : (
                    review && (
                      <span className="flex items-center gap-1 py-0.5">
                        {choice !== undefined && <span className="px-1 text-xs text-foreground/70">{choice ? "Kept" : "Undone"}</span>}
                        {choice !== false && (
                          <button
                            type="button"
                            data-do="undo"
                            className={quiet}
                            onClick={() => {
                              const next = decide({ [unit.id]: false });
                              const more = choice === undefined ? units.find((one) => next[one.id] === undefined) : undefined;
                              visit(more?.id ?? unit.id, more ? "[data-do=undo]" : "button");
                            }}
                          >
                            <UndoIcon aria-hidden className="size-3.5" />
                            {choice ? "Undo instead" : "Undo"}
                          </button>
                        )}
                        {!choice && (
                          <button
                            type="button"
                            data-do="keep"
                            className={first ? cn(button, "bg-foreground text-background hover:bg-foreground/85") : quiet}
                            onClick={() => {
                              const next = decide({ [unit.id]: true });
                              const more = choice === undefined ? units.find((one) => next[one.id] === undefined) : undefined;
                              visit(more?.id ?? unit.id, more ? "[data-do=keep]" : "button");
                            }}
                          >
                            <CheckIcon aria-hidden className="size-3.5" />
                            {choice === false ? "Keep instead" : "Keep"}
                          </button>
                        )}
                      </span>
                    )
                  )}
                </div>
              </Fold>
              {block.map((line) => row(line))}
            </div>
          );
        })}
      </div>

      {units.length > 0 && (
        <div className="flex items-center gap-1 border-t py-2 pr-2 pl-2">
          <button type="button" aria-label="Previous change" className={cn(quiet, "w-8 justify-center px-0")} onClick={() => visit((now + units.length - 1) % units.length)}>
            <ChevronUpIcon aria-hidden className="size-4" />
          </button>
          <button type="button" aria-label="Next change" className={cn(quiet, "w-8 justify-center px-0")} onClick={() => visit((now + 1) % units.length)}>
            <ChevronDownIcon aria-hidden className="size-4" />
          </button>
          <p role="status" className="mr-auto px-2 text-xs text-foreground/75 tabular-nums">
            {!review ? `${units.length} change${units.length === 1 ? "" : "s"}` : left ? `${units.length - left} of ${units.length}` : `All ${units.length}`}
            {review && <span className="@max-md:sr-only"> looked at</span>}
          </p>
          {review && left > 0 && (
            <button type="button" className={quiet} onClick={() => decide(Object.fromEntries(units.filter((unit) => kept[unit.id] === undefined).map((unit) => [unit.id, true])))}>
              {left === units.length ? "Keep all" : "Keep the rest"}
            </button>
          )}
          <button
            type="button"
            className={review && !left ? cn(button, "bg-foreground text-background hover:bg-foreground/85") : quiet}
            onClick={async () => {
              await navigator.clipboard.writeText(codeWith(kept));
              setCopied(true);
            }}
          >
            {copied ? <CheckIcon aria-hidden className="size-3.5" /> : <Copy2Icon aria-hidden className="size-3.5" />}
            {copied ? "Copied" : "Copy file"}
          </button>
        </div>
      )}
    </section>
  );
}
