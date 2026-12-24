"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/** Both from 0 to 1. x goes from left to right, y from the bottom up. */
export interface Tone {
  x: number;
  y: number;
}

export interface InOtherWordsProps extends React.ComponentProps<"div"> {
  /** Ready versions, laid out like the pad: the top row first, and in each row from left to right. */
  versions?: string[][];
  /** Or the text as it is now, when something else writes it. It may arrive in pieces. */
  text?: string;
  /** While a new text is on its way. */
  pending?: boolean;
  /** What the left and the right of the pad stand for. */
  across?: [string, string];
  /** What the bottom and the top of the pad stand for. */
  upright?: [string, string];
  tone?: Tone;
  defaultTone?: Tone;
  /** While it moves. */
  onToneChange?: (tone: Tone) => void;
  /** Once it is let go. The moment to ask for a new text. */
  onToneCommit?: (tone: Tone) => void;
  /** Below the text, such as a button to use it. */
  children?: React.ReactNode;
  /** Color behind new words, for a moment. */
  marker?: string;
  /** Text for the number of words. */
  count?: (words: number) => string;
}

interface Word {
  key: number;
  text: string;
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const plain = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") || word;
const split = (text: string) => text.split(/\s+/).filter(Boolean);

/** The new words, where each one that was there before keeps its key. */
function rewrite(before: Word[], text: string, fresh: number): Word[] {
  const [a, b] = [before.map((word) => plain(word.text)), split(text)];
  const c = b.map(plain);
  // The longest run of words both texts share, in the same order.
  const best = Array.from({ length: a.length + 1 }, () => new Array<number>(c.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = c.length - 1; j >= 0; j--) best[i][j] = a[i] === c[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const keys = new Array<number>(c.length).fill(-1);
  const left = new Set(a.keys());
  for (let i = 0, j = 0; i < a.length && j < c.length; ) {
    if (a[i] === c[j]) {
      keys[j++] = before[i].key;
      left.delete(i++);
    } else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  // A longer word that moved to another place is still the same word.
  for (const [j, word] of c.entries()) {
    if (keys[j] >= 0 || word.length < 4) continue;
    const i = [...left].find((one) => a[one] === word);
    if (i === undefined) continue;
    keys[j] = before[i].key;
    left.delete(i);
  }
  return b.map((word, j) => ({ key: keys[j] >= 0 ? keys[j] : fresh + j, text: word }));
}

/** Text that rewrites itself. Words that stay slide to their new place, the others make room. */
function Words({ text, className, style }: { text: string; className?: string; style?: React.CSSProperties }) {
  const [now, setNow] = React.useState(() => ({ text, words: rewrite([], text, 0), fresh: split(text).length }));
  if (now.text !== text) setNow({ text, words: rewrite(now.words, text, now.fresh), fresh: now.fresh + split(text).length });
  const line = React.useRef<HTMLParagraphElement>(null);
  const ghosts = React.useRef<HTMLDivElement>(null);
  const seats = React.useRef(new Map<string, { x: number; y: number; text: string }>());

  const measure = (node: HTMLElement) => new Map([...node.querySelectorAll<HTMLElement>("[data-word]")].map((word) => [word.dataset.word!, { x: word.offsetLeft, y: word.offsetTop, text: word.textContent! }]));
  React.useLayoutEffect(() => {
    const [before, after] = [seats.current, measure(line.current!)];
    seats.current = after;
    if (!before.size || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const node of line.current!.querySelectorAll<HTMLElement>("[data-word]")) {
      const [was, is] = [before.get(node.dataset.word!), after.get(node.dataset.word!)!];
      if (!was) {
        node.animate([{ opacity: 0, filter: "blur(4px)" }, { opacity: 1, filter: "blur(0)" }], { duration: 320, delay: 140, easing: "ease-out", fill: "backwards" });
        node.animate([{ backgroundColor: "var(--mark)" }, { backgroundColor: "var(--mark)", offset: 0.5 }, { backgroundColor: "transparent" }], { duration: 2200, delay: 140 });
        continue;
      }
      // It may still be on its way from the last time.
      const moving = new DOMMatrix(getComputedStyle(node).transform);
      const [dx, dy] = [was.x + moving.e - is.x, was.y + moving.f - is.y];
      for (const old of node.getAnimations()) if (old.id === "slide") old.cancel();
      if (Math.hypot(dx, dy) > 0.5) node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { id: "slide", duration: 520, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    }
    for (const [key, { x, y, text: word }] of before) {
      if (after.has(key)) continue;
      const ghost = document.createElement("span");
      ghost.textContent = word;
      ghost.style.cssText = `position:absolute;left:${x}px;top:${y}px;white-space:pre;line-height:1.35`;
      ghosts.current!.append(ghost);
      ghost.animate([{ opacity: 1 }, { opacity: 0, filter: "blur(4px)" }], { duration: 240, easing: "ease-out", fill: "forwards" }).onfinish = () => ghost.remove();
    }
  }, [now.words]);
  React.useEffect(() => {
    const node = line.current!;
    const resize = new ResizeObserver(() => (seats.current = measure(node)));
    resize.observe(node);
    return () => resize.disconnect();
  }, []);

  return (
    <div aria-hidden className={cn("relative", className)} style={style}>
      <p ref={line}>
        {now.words.map((word) => (
          // With the space that follows, so new words in a row share one stroke of the marker.
          <span key={word.key} data-word={word.key} className="inline-block leading-[1.35] whitespace-pre">
            {`${word.text} `}
          </span>
        ))}
      </p>
      <div ref={ghosts} className="pointer-events-none absolute inset-0" />
    </div>
  );
}

/** A pad for the tone of a text. Drag the little message toward warm or formal, short or long, and the words follow. */
export function InOtherWords({
  versions,
  text = "",
  pending = false,
  across = ["Formal", "Warm"],
  upright = ["Short", "Long"],
  tone,
  defaultTone = { x: 0.5, y: 0.5 },
  onToneChange,
  onToneCommit,
  children,
  marker = "#ffd23f",
  count = (words) => `${words} ${words === 1 ? "word" : "words"}`,
  className,
  ...props
}: InOtherWordsProps) {
  const [own, setOwn] = React.useState(defaultTone);
  const { x, y } = tone ?? own;
  const [held, setHeld] = React.useState(false);
  const pad = React.useRef<HTMLDivElement>(null);
  const inputs = React.useRef<Record<"x" | "y", HTMLInputElement | null>>({ x: null, y: null });
  /** Steps from one end to the other. Ready versions have their own places, anything else is free. */
  const [cols, rows] = versions ? [versions[0].length - 1, versions.length - 1] : [10, 10];
  const near = (value: number, steps: number) => (steps ? Math.round(value * steps) / steps : 0.5);
  const current = versions ? versions[Math.round((1 - y) * rows)][Math.round(x * cols)] : text;
  // Read out once it has settled, not on the way there.
  const [said, setSaid] = React.useState(current);
  if (!held && said !== current) setSaid(current);

  const move = (next: Tone, done: boolean) => {
    const at = done && versions ? { x: near(next.x, cols), y: near(next.y, rows) } : next;
    if (at.x !== x || at.y !== y) {
      if (!tone) setOwn(at);
      onToneChange?.(at);
    }
    if (done) onToneCommit?.(at);
  };
  const follow = (event: React.PointerEvent): Tone => {
    const box = pad.current!.getBoundingClientRect();
    return { x: clamp((event.clientX - box.left) / box.width), y: clamp(1 - (event.clientY - box.top) / box.height) };
  };
  const key = (event: React.KeyboardEvent) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (!way) return;
    event.preventDefault();
    // One handle for the eye, two sliders for a screen reader. The arrow decides which one it is.
    inputs.current[way[0] ? "x" : "y"]?.focus();
    move({ x: clamp(near(x, cols) + way[0] / (cols || 1)), y: clamp(near(y, rows) + way[1] / (rows || 1)) }, true);
  };
  const place = (value: number, [low, high]: [string, string]) => (value < 0.4 ? low : value > 0.6 ? high : `Between ${low.toLowerCase()} and ${high.toLowerCase()}`);
  const words = split(current).length;

  return (
    <div className={cn("@container", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 @2xl:grid-cols-[auto_minmax(0,1fr)] @2xl:gap-10">
        <div role="group" aria-label={`${across.join(" to ")}, ${upright.join(" to ")}`} className="mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm font-medium [--size:clamp(5rem,100cqw-12.5rem,7.5rem)] @max-2xl:order-last @md:[--size:160px]">
          <span aria-hidden className="col-start-2 text-center">{upright[1]}</span>
          <span aria-hidden className="col-start-1 text-right">{across[0]}</span>
          <div
            className="cursor-grab touch-none rounded-3xl bg-muted p-10 has-focus-visible:ring-3 has-focus-visible:ring-ring data-held:cursor-grabbing"
            data-held={held || undefined}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              inputs.current.x?.focus({ focusVisible: false } as FocusOptions);
              setHeld(true);
              move(follow(event), false);
            }}
            onPointerMove={(event) => held && move(follow(event), false)}
            onPointerUp={(event) => {
              if (!held) return;
              setHeld(false);
              move(follow(event), true);
            }}
            onPointerCancel={() => {
              setHeld(false);
              move({ x, y }, true);
            }}
          >
            <div ref={pad} className="relative size-(--size)" style={{ "--x": `${x * 100}%`, "--y": `${(1 - y) * 100}%` } as React.CSSProperties}>
              {/* Dots, and larger ones around the handle. */}
              <div aria-hidden className="absolute -inset-5 bg-[radial-gradient(circle,currentColor_1px,transparent_1.6px)] bg-size-[20px_20px] text-foreground/35" />
              <div
                aria-hidden
                className={cn("absolute -inset-5 bg-[radial-gradient(circle,currentColor_2.2px,transparent_2.9px)] bg-size-[20px_20px]", !held && "transition-[mask-position] duration-300")}
                style={{ maskImage: "radial-gradient(circle 74px, #000 30%, transparent)", maskRepeat: "no-repeat", maskSize: "148px 148px", maskPosition: `calc(${x} * var(--size) - 54px) calc(${1 - y} * var(--size) - 54px)` }}
              />
              {/* The handle is a small message. Formal is square, warm is round, and it has as much to say as the text. */}
              <span
                aria-hidden
                className={cn(
                  "absolute top-(--y) left-(--x) flex -translate-1/2 flex-col justify-center gap-[4.5px] bg-foreground px-2.5 shadow-lg shadow-black/25 transition-[left,top,width,height,border-radius,scale] duration-300 ease-[cubic-bezier(0.2,1.2,0.4,1)] motion-reduce:transition-none",
                  held && "scale-112 duration-[0ms,0ms,300ms,300ms,300ms,300ms]",
                )}
                style={{ width: 36 + y * 20, height: 30 + y * 12, borderRadius: `${`${4 + x * 17}px `.repeat(3)}4px` }}
              >
                {[0, 0.34, 0.72].map((from, i) => (
                  <span
                    key={from}
                    className={cn("h-[3px] origin-left rounded-full bg-background transition-[scale,margin,opacity] duration-300 motion-reduce:transition-none", i === 2 && "w-2/3", pending && "motion-safe:animate-pulse")}
                    style={y < from ? { scale: "0 1", opacity: 0, marginBottom: -8 } : undefined}
                  />
                ))}
              </span>
            </div>
            {(["x", "y"] as const).map((axis) => (
              <input
                key={axis}
                ref={(node) => {
                  inputs.current[axis] = node;
                }}
                type="range"
                min={0}
                max={1}
                step={1 / ((axis === "x" ? cols : rows) || 1)}
                value={axis === "x" ? x : y}
                aria-label={(axis === "x" ? across : upright).join(" to ")}
                aria-valuetext={place(axis === "x" ? x : y, axis === "x" ? across : upright)}
                aria-orientation={axis === "x" ? "horizontal" : "vertical"}
                onChange={(event) => move(axis === "x" ? { x: Number(event.target.value), y } : { x, y: Number(event.target.value) }, true)}
                onKeyDown={key}
                className="sr-only"
              />
            ))}
          </div>
          <span aria-hidden>{across[1]}</span>
          <span aria-hidden className="col-start-2 text-center">{upright[0]}</span>
        </div>

        <div className="flex h-full flex-col rounded-3xl border bg-card p-6 text-card-foreground shadow-sm">
          <div className={cn("grid flex-1 text-lg leading-relaxed text-pretty transition-opacity", pending && "opacity-50")}>
            {/* All of them take the same space, so nothing below moves. */}
            {versions?.flat().map((one, i) => (
              <p key={i} aria-hidden className="invisible col-start-1 row-start-1 pr-[0.3em]">
                {one}
              </p>
            ))}
            <Words
              text={current}
              className="col-start-1 row-start-1 [--mark:color-mix(in_srgb,var(--marker)_45%,transparent)] dark:[--mark:color-mix(in_srgb,var(--marker)_30%,transparent)]"
              style={{ "--marker": marker } as React.CSSProperties}
            />
            <p aria-live="polite" className="sr-only">
              {said}
            </p>
          </div>
          <div className="mt-5 flex min-h-10 items-center justify-between gap-4 text-sm text-muted-foreground">
            {count(words)}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
