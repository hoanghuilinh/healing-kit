"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface DraftReviewProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  /** What the person wrote. */
  before: string;
  /** What the assistant suggests. */
  after: string;
  /** Runs with the text as it now stands, each time a change is flipped. */
  onChange?: (text: string) => void;
  /** Runs when the person is happy with it. */
  onDone?: (text: string) => void;
  /** Show the losing words crossed out, or only the text as it will read. */
  show?: "both" | "result";
  /** Color behind suggested words. */
  tint?: string;
  /** Text on the main button. */
  doneLabel?: string;
}

type Part = { same: string } | { old: string; new: string };

// Scripts written without spaces are compared letter by letter.
const cutWords = (text: string) => text.match(/\s+|[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]|[^\s\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]+/gu) ?? [];

/** Compares two texts word by word, and joins changes that sit side by side into one. */
function compare(before: string, after: string): Part[] {
  const a = cutWords(before);
  const b = cutWords(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;

  const rows = a.length - start - end;
  const cols = b.length - start - end;
  const table = Array.from({ length: rows + 1 }, () => new Uint32Array(cols + 1));
  // Matching a word counts for more than matching a space.
  const worth = (word: string) => (word.trim() ? 4 : 1);
  for (let i = rows - 1; i >= 0; i--)
    for (let j = cols - 1; j >= 0; j--)
      table[i][j] = Math.max(table[i + 1][j], table[i][j + 1], a[start + i] === b[start + j] ? table[i + 1][j + 1] + worth(a[start + i]) : 0);

  const parts: Part[] = [];
  const add = (kind: "same" | "old" | "new", word: string) => {
    const last = parts.at(-1);
    if (kind === "same") {
      if (last && "same" in last) last.same += word;
      else parts.push({ same: word });
    } else {
      if (last && "old" in last) last[kind] += word;
      else parts.push({ old: "", new: "", [kind]: word });
    }
  };
  a.slice(0, start).forEach((word) => add("same", word));
  let i = 0;
  let j = 0;
  while (i < rows || j < cols) {
    if (i < rows && j < cols && a[start + i] === b[start + j]) {
      add("same", a[start + i]);
      i++;
      j++;
    } else if (j >= cols || (i < rows && table[i + 1][j] >= table[i][j + 1])) add("old", a[start + i++]);
    else add("new", b[start + j++]);
  }
  a.slice(a.length - end).forEach((word) => end && add("same", word));

  // One short word left standing between two changes reads as noise, so the three become one.
  for (let at = parts.length - 2; at > 0; at--) {
    const [left, middle, right] = [parts[at - 1], parts[at], parts[at + 1]];
    if (!("same" in middle) || !("old" in left) || !("old" in right) || middle.same.trim().length > 3 || middle.same.includes("\n")) continue;
    parts.splice(at - 1, 3, { old: left.old + middle.same + right.old, new: left.new + middle.same + right.new });
  }
  // A space both sides share belongs to the text around the change.
  return parts.flatMap((part) => {
    if ("same" in part) return [part];
    const head = part.old && part.new && /^\s/.test(part.old) && part.old[0] === part.new[0] ? part.old[0] : "";
    const tail = part.old.length > 1 && part.new.length > 1 && /\s$/.test(part.old) && part.old.at(-1) === part.new.at(-1) ? part.old.at(-1)! : "";
    const trim = (text: string) => text.slice(head.length, tail ? -1 : undefined);
    return [...(head ? [{ same: head }] : []), { old: trim(part.old), new: trim(part.new) }, ...(tail ? [{ same: tail }] : [])];
  });
}

const describe = (part: { old: string; new: string }) =>
  part.old.trim() && part.new.trim() ? `“${part.old.trim()}” becomes “${part.new.trim()}”` : part.new.trim() ? `Add “${part.new.trim()}”` : `Remove “${part.old.trim() || "space"}”`;

/** Suggested edits inside the text itself. Press any change to flip it back to your words. */
export function DraftReview(props: DraftReviewProps) {
  // A new pair of texts starts a new review.
  return <Review key={`${props.before}\u0000${props.after}`} {...props} />;
}

function Review({ before, after, onChange, onDone, show = "both", tint = "#22c55e", doneLabel = "Use this text", className, style, ...props }: DraftReviewProps) {
  const parts = React.useMemo(() => compare(before, after), [before, after]);
  const total = parts.filter((part) => "old" in part).length;
  const [back, setBack] = React.useState<ReadonlySet<number>>(new Set());
  const text = React.useRef<HTMLDivElement>(null);
  const read = (off: ReadonlySet<number>) => parts.map((part, i) => ("same" in part ? part.same : off.has(i) ? part.old : part.new)).join("");
  const kept = total - back.size;

  const change = (next: Set<number>) => {
    setBack(next);
    onChange?.(read(next));
  };
  const flip = (i: number) => {
    const next = new Set(back);
    if (!next.delete(i)) next.add(i);
    change(next);
  };
  const onKey = (event: React.KeyboardEvent, i: number) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      flip(i);
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const all = Array.from(text.current?.querySelectorAll<HTMLElement>("[role=switch]") ?? []);
    all.at((all.indexOf(event.currentTarget as HTMLElement) + step) % all.length)?.focus();
  };

  const word = "rounded-[3px] bg-no-repeat transition-[background-size,color] duration-300 ease-out motion-reduce:transition-none [background-position:0_0,0_56%] py-[0.15em]";
  const won = "[background-size:100%_100%,0%_1.5px]";
  const lost = "text-muted-foreground [background-size:0%_100%,100%_1.5px]";
  const strike = "linear-gradient(currentColor,currentColor)";
  const wash = "linear-gradient(var(--wash),var(--wash))";
  const plain = "linear-gradient(color-mix(in oklab,currentColor 10%,transparent),color-mix(in oklab,currentColor 10%,transparent))";
  return (
    <div className={cn("w-full", className)} style={{ "--wash": `color-mix(in oklab, ${tint} 24%, transparent)`, ...style } as React.CSSProperties} {...props}>
      <div ref={text} className="text-[1.0625rem] leading-8 whitespace-pre-wrap">
        {parts.map((part, i) => {
          if ("same" in part) return <React.Fragment key={i}>{part.same}</React.Fragment>;
          const on = !back.has(i);
          return (
            <span
              key={i}
              role="switch"
              tabIndex={0}
              aria-checked={on}
              aria-label={describe(part)}
              onClick={() => flip(i)}
              onKeyDown={(event) => onKey(event, i)}
              className="cursor-pointer rounded-[3px] outline-none py-[0.15em] hover:bg-foreground/8 focus-visible:ring-3 focus-visible:ring-ring/60 [-webkit-tap-highlight-color:transparent]"
            >
              {part.old && (
                <Words text={part.old} hidden={show === "result" && on} className={cn(word, on ? lost : won)} style={{ backgroundImage: `${plain},${strike}` }} />
              )}
              {show === "both" && part.old && part.new && !/\s$/.test(part.old) && !/^\s/.test(part.new) && " "}
              {part.new && <Words text={part.new} hidden={show === "result" && !on} className={cn(word, on ? won : lost)} style={{ backgroundImage: `${wash},${strike}` }} />}
            </span>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-3 border-t pt-4 text-sm">
        <p aria-live="polite" className="mr-auto text-muted-foreground max-sm:basis-full">
          {total === 0 ? "Nothing to change." : `${kept} of ${total} ${total === 1 ? "change" : "changes"} kept`}
        </p>
        {total > 0 && (
          <button
            type="button"
            onClick={() => change(new Set(kept ? parts.flatMap((part, i) => ("old" in part ? [i] : [])) : []))}
            className="h-11 rounded-full px-4 font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {kept ? "Back to mine" : "Take them all"}
          </button>
        )}
        <button type="button" onClick={() => onDone?.(read(back))} className="h-11 rounded-full bg-primary px-5 font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50">
          {doneLabel}
        </button>
      </div>
    </div>
  );
}

/** Ink covers the words and not the spaces around them. */
function Words({ text, hidden, ...props }: { text: string; hidden: boolean; className: string; style: React.CSSProperties }) {
  if (hidden) return null;
  const words = text.trim();
  if (!words) return text;
  const at = text.indexOf(words);
  return (
    <span aria-hidden>
      {text.slice(0, at)}
      <span {...props}>{words}</span>
      {text.slice(at + words.length)}
    </span>
  );
}
