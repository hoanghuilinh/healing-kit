"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SecondDraftProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** The line as it changes. Only the words that differ are taken out and typed again. */
  drafts: string[];
  /** Letters per second. */
  speed?: number;
  /** Seconds to look at a draft before changing it. */
  hold?: number;
  /** Start again after the last draft. By default the last one stays. */
  loop?: boolean;
  /** Color behind words that are about to go. */
  mark?: string;
}

/** What two drafts share at both ends, cut at whole words. */
function compare(from: string, to: string) {
  const [a, b] = [from.split(/(?<=\s)/), to.split(/(?<=\s)/)];
  let start = 0;
  while (start < a.length && start < b.length && a[start].trim() === b[start].trim()) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  const head = a.slice(0, start).join("").length;
  const tail = a.slice(a.length - end).join("").length;
  const fresh = b.slice(0, start).join("").length;
  return { head, old: from.length - tail, text: to.slice(fresh, to.length - tail) };
}

/** Text that is written the way people write: it types, thinks again, takes out one word and puts in a better one. */
export function SecondDraft({ ref, drafts, speed = 22, hold = 1.4, loop = false, mark = "color-mix(in oklab, var(--primary) 18%, transparent)", className, ...props }: SecondDraftProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const before = React.useRef<HTMLSpanElement>(null);
  const picked = React.useRef<HTMLSpanElement>(null);
  const after = React.useRef<HTMLSpanElement>(null);
  const caret = React.useRef<HTMLSpanElement>(null);
  const last = drafts.at(-1) ?? "";
  const key = drafts.join("\n");

  React.useEffect(() => {
    const lines = key.split("\n");
    const show = (left: string, middle = "", right = "") => {
      before.current!.textContent = left;
      picked.current!.textContent = middle;
      after.current!.textContent = right;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(lines.at(-1)!);
      caret.current!.hidden = true;
      return;
    }
    let stopped = false;
    let clock: ReturnType<typeof setTimeout>;
    let seen = false;
    let wake: (() => void) | null = null;
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) wake?.();
    });
    watch.observe(root.current!);

    const wait = (ms: number) =>
      new Promise<void>((ready) => {
        clock = setTimeout(() => (seen ? ready() : (wake = ready)), ms);
      });
    /** People are quick inside a word and slow after a comma. */
    const beat = (letter: string) => (1000 / speed) * (0.55 + Math.random() * 0.9) * (/[,;:]/.test(letter) ? 5 : /[.!?]/.test(letter) ? 8 : letter === " " ? 1.5 : 1);
    const type = async (left: string, text: string, right: string) => {
      for (let i = 1; i <= text.length && !stopped; i++) {
        show(left + text.slice(0, i), "", right);
        await wait(beat(text[i - 1]));
      }
    };
    const write = async () => {
      show("");
      await wait(350);
      let now = "";
      do {
        for (const line of lines) {
          if (stopped) return;
          const { head, old, text } = compare(now, line);
          const [left, middle, right] = [now.slice(0, head), now.slice(head, old), now.slice(old)];
          caret.current!.dataset.busy = "";
          if (middle) {
            // Reads back to the word, picks it, and only then takes it out.
            show(left + middle, "", right);
            await wait(320);
            show(left, middle, right);
            await wait(520);
            if (stopped) return;
            show(left, "", right);
            await wait(180);
          }
          await type(left, text, right);
          if (stopped) return;
          show(line);
          delete caret.current!.dataset.busy;
          now = line;
          await wait(hold * 1000);
        }
      } while (loop && lines.length > 1);
      if (!stopped) caret.current!.dataset.done = "";
    };
    delete caret.current!.dataset.done;
    write();
    return () => {
      stopped = true;
      clearTimeout(clock);
      watch.disconnect();
    };
  }, [key, speed, hold, loop]);

  return (
    <span ref={root} className={cn("relative grid", className)} {...props}>
      <style href="second-draft" precedence="default">
        {`@keyframes second-draft-blink { 50% { opacity: 0; } }`}
      </style>
      <span className="sr-only">{last}</span>
      {/* Every draft, unseen, so the page never jumps when a line gets longer. */}
      {drafts.map((draft, i) => (
        <span key={i} aria-hidden className="invisible col-start-1 row-start-1">
          {draft}
        </span>
      ))}
      <span aria-hidden className="col-start-1 row-start-1">
        <span ref={before} />
        <span ref={picked} className="rounded-[0.1em] box-decoration-clone" style={{ background: mark }} />
        <span
          ref={caret}
          className="-mr-[0.08em] inline-block h-[1em] w-[0.08em] translate-y-[0.14em] rounded-full bg-current not-data-busy:animate-[second-draft-blink_1.1s_steps(1)_infinite] data-done:animate-none data-done:opacity-0 data-done:transition-opacity data-done:duration-500 motion-reduce:hidden"
        />
        <span ref={after} />
      </span>
    </span>
  );
}
