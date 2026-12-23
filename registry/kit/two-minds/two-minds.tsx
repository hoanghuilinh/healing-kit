"use client";

import * as React from "react";
import { CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface TwoMindsPart {
  /** What this part is about. Parts with the same topic sit side by side. */
  topic: string;
  text: string;
  /** Words to mark. Left out, it marks the numbers the other side does not have. */
  marks?: string[];
}

export interface TwoMindsAnswer {
  name: string;
  /** A few words about where it comes from. */
  note?: string;
  parts: TwoMindsPart[];
}

export interface TwoMindsProps extends Omit<React.ComponentProps<"section">, "children"> {
  question?: string;
  answers: [TwoMindsAnswer, TwoMindsAnswer];
  /** Gets the finished answer, and which side each topic came from. */
  onUse?: (text: string, picks: Record<string, 0 | 1>) => void;
  /** Mark what the two sides do not agree on. */
  marks?: boolean;
  /** Milliseconds for a pick to slide across. */
  duration?: number;
}

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/80";
const button = "h-10 shrink-0 rounded-full px-4 text-sm font-medium transition-colors";
const NUMBERS = /\d+(?:[.,:]\d+)*(?:\s?(?:°[CF]?|%|kg|g|ml|l|km|cm|m|h|min|seconds?|minutes?|hours?|days?|weeks?|months?|years?|times)(?![a-z]))?/gi;
const plain = (words: string) => words.toLowerCase().replace(/\s/g, "");

/** The words of a part, with some of them marked. */
function Marked({ text, words }: { text: string; words: string[] }) {
  const spots = words.flatMap((word) => {
    const at = text.toLowerCase().indexOf(word.toLowerCase());
    return at < 0 ? [] : [[at, at + word.length]];
  });
  spots.sort((a, b) => a[0] - b[0]);
  const clear = spots.filter(([from], i) => i === 0 || from >= spots[i - 1][1]);
  return (
    <>
      {clear.map(([from, to], i) => (
        <React.Fragment key={from}>
          {text.slice(clear[i - 1]?.[1] ?? 0, from)}
          <mark className="rounded-[0.25em] bg-amber-200/80 box-decoration-clone mx-[-0.15em] px-[0.15em] py-[0.05em] text-inherit transition-colors in-data-off:bg-transparent motion-reduce:transition-none dark:bg-amber-300/25 dark:in-data-off:bg-transparent">{text.slice(from, to)}</mark>
        </React.Fragment>
      ))}
      {text.slice(clear.at(-1)?.[1] ?? 0)}
    </>
  );
}

/** Two answers to one question, part by part. Keep one whole, or take the best of both. */
export function TwoMinds({ ref, question, answers, onUse, marks = true, duration = 320, className, style, ...props }: TwoMindsProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const id = React.useId();
  const [picks, setPicks] = React.useState<Record<string, 0 | 1>>({});
  const [done, setDone] = React.useState(false);
  const refocus = React.useRef("");

  // Every topic once, in the order they come. One that only the second answer has goes after the one before it.
  const topics = answers[0].parts.map((part) => part.topic);
  answers[1].parts.forEach(({ topic }, i, all) => {
    if (!topics.includes(topic)) topics.splice(i ? topics.indexOf(all[i - 1].topic) + 1 : 0, 0, topic);
  });
  const part = (side: 0 | 1, topic: string) => answers[side].parts.find((one) => one.topic === topic);
  const wordsFor = (side: 0 | 1, topic: string) => {
    const [own, other] = [part(side, topic), part(side ? 0 : 1, topic)];
    if (!marks || !own || !other) return [];
    const theirs = (other.text.match(NUMBERS) ?? []).map(plain);
    return own.marks ?? (own.text.match(NUMBERS) ?? []).filter((number) => !theirs.includes(plain(number)));
  };

  const count = (side: 0 | 1) => topics.filter((topic) => picks[topic] === side).length;
  const open = topics.length - count(0) - count(1);
  const mix = ([0, 1] as const).filter((side) => count(side)).map((side) => `${count(side)} from ${answers[side].name}`).join(", ");

  React.useEffect(() => {
    if (refocus.current) root.current!.querySelector<HTMLElement>(`[data-${refocus.current}]`)?.focus();
    refocus.current = "";
  }, [done]);

  const use = () => {
    if (open) return;
    refocus.current = "answer";
    setDone(true);
    onUse?.(topics.flatMap((topic) => part(picks[topic], topic)?.text ?? []).join("\n\n"), picks);
  };

  return (
    <section ref={root} aria-labelledby={question ? `${id}q` : undefined} aria-label={question ? undefined : "Two answers"} className={cn("@container w-full text-foreground", className)} style={{ "--slide": `${duration}ms`, ...style } as React.CSSProperties} {...props}>
      {question && (
        <h2 id={`${id}q`} className="mb-6 max-w-xl text-2xl leading-tight font-semibold tracking-tight text-balance">
          {question}
        </h2>
      )}

      {done ? (
        <div>
          <p data-answer tabIndex={-1} className="text-sm text-muted-foreground outline-none">
            {mix}
          </p>
          <div className="mt-4 max-w-2xl space-y-4">
            {topics.map((topic, i) => {
              const text = part(picks[topic], topic)?.text;
              if (!text) return null;
              return (
                <p
                  key={topic}
                  // Each part comes in from the side it was on.
                  className={cn("text-pretty transition-[opacity,translate] ease-out motion-reduce:transition-none motion-safe:starting:opacity-0", picks[topic] ? "motion-safe:starting:translate-x-16" : "motion-safe:starting:-translate-x-16")}
                  style={{ transitionDuration: "calc(var(--slide) * 1.6)", transitionDelay: `${i * 50}ms` }}
                >
                  {text}
                </p>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              refocus.current = "use";
              setDone(false);
            }}
            className={cn(button, "mt-6 bg-muted hover:bg-muted/70", focus)}
          >
            Compare again
          </button>
        </div>
      ) : (
        <>
          <div className="[--gap:0.75rem]">
            <div className="grid grid-cols-2 gap-x-(--gap) pb-2 @2xl:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)] @2xl:pb-3">
              <span className="hidden @2xl:block" />
              {answers.map((answer, side) => {
                const all = topics.every((topic) => picks[topic] === side);
                return (
                  <div key={side} className="flex flex-col items-start justify-between gap-3 text-sm @2xl:flex-row @2xl:items-center @2xl:pr-2 @2xl:pl-4">
                    <div className="min-w-0 max-w-full">
                      <p id={`${id}n${side}`} className="truncate font-semibold">
                        {answer.name}
                      </p>
                      {answer.note && <p className="text-muted-foreground @2xl:truncate">{answer.note}</p>}
                    </div>
                    <button type="button" aria-pressed={all} onClick={() => setPicks(Object.fromEntries(topics.map((topic) => [topic, side as 0 | 1])))} className={cn(button, "border aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background not-aria-pressed:hover:bg-muted", focus)}>
                      Keep all of it
                      <span className="sr-only">, {answer.name}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {topics.map((topic, i) => {
              const pick = picks[topic];
              const joins = (next?: string) => pick !== undefined && next !== undefined && picks[next] === pick;
              return (
                <fieldset key={topic} className="relative isolate m-0 min-w-0 border-0 p-0">
                  <legend className="float-left w-full pt-6 pb-2 text-sm font-semibold @2xl:w-[6.5rem] @2xl:py-4 @2xl:font-medium">{topic}</legend>
                  <div className="clear-left -mx-3 grid gap-x-(--gap) @2xl:clear-none @2xl:mx-0 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @2xl:pl-(--gap)">
                    {([0, 1] as const).map((side) => {
                      const own = part(side, topic);
                      const mine = pick === side;
                      return (
                        <label
                          key={side}
                          className="group/side relative flex cursor-pointer gap-3 rounded-2xl px-3 py-3 text-sm leading-relaxed transition-colors has-checked:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/80 motion-reduce:transition-none @2xl:px-4 @2xl:py-4 @2xl:has-checked:bg-transparent"
                        >
                          {side === 0 && (
                            // One panel for both sides. It slides over to the one you take, and joins up with the parts above and below.
                            <span
                              aria-hidden
                              data-up={joins(topics[i - 1]) || undefined}
                              data-down={joins(topics[i + 1]) || undefined}
                              className={cn(
                                "absolute inset-0 -z-10 hidden rounded-2xl bg-muted transition-[translate,opacity,border-radius] duration-(--slide) ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none @2xl:block @2xl:data-down:-bottom-px @2xl:data-down:rounded-b-none @2xl:data-up:rounded-t-none",
                                pick === undefined && "opacity-0",
                                pick === 1 && "translate-x-[calc(100%+var(--gap))]",
                              )}
                            />
                          )}
                          <span className="min-w-0 flex-1">
                            <span aria-hidden className="mb-0.5 block text-xs text-muted-foreground @2xl:hidden">
                              {answers[side].name}
                            </span>
                            <span id={`${id}t${i}s${side}`} data-off={(pick !== undefined && !mine) || !own || undefined} className="block text-pretty transition-colors data-off:text-muted-foreground motion-reduce:transition-none">
                              {own ? <Marked text={own.text} words={wordsFor(side, topic)} /> : "Says nothing about this."}
                            </span>
                          </span>
                          <input type="radio" name={`${id}${i}`} checked={mine} onChange={() => setPicks((all) => ({ ...all, [topic]: side }))} aria-labelledby={`${id}n${side}`} aria-describedby={`${id}t${i}s${side}`} className="peer sr-only" />
                          <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full border border-foreground/25 text-transparent transition-colors group-hover/side:border-foreground/60 peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background motion-reduce:transition-none">
                            <CheckIcon size={14} />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {open === topics.length ? "Take the better one of each pair, or keep one whole." : [mix, open && `${open} to go`].filter(Boolean).join(", ")}
            </p>
            <button type="button" data-use aria-disabled={open > 0} onClick={use} className={cn(button, "bg-primary text-primary-foreground aria-disabled:bg-muted aria-disabled:text-muted-foreground not-aria-disabled:hover:bg-primary/85", focus)}>
              Use this answer
            </button>
          </div>
        </>
      )}
    </section>
  );
}
