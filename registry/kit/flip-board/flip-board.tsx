"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FlipBoardProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What the board says. `\n` starts a new row. A list takes turns. */
  text: string | string[];
  /** Tiles in a row. Longer rows are cut. */
  columns?: number;
  /** Seconds each text stays, when there are several. 0 holds the first. */
  every?: number;
  /** Letters that pass by before a tile lands on the right one. */
  flips?: number;
  /** Milliseconds for one letter to fall. */
  pace?: number;
  /** Largest height of a tile, in pixels. Tiles shrink to fit the width. */
  size?: number;
}

const RING = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-";

/** Departure board. Every tile falls through a few letters before it lands. */
export function FlipBoard({ ref, text, columns = 16, every = 5, flips = 6, pace = 80, size = 64, className, style, ...props }: FlipBoardProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const texts = typeof text === "string" ? [text] : text;
  const [turn, setTurn] = React.useState(0);
  const [seen, setSeen] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const rows = Math.max(...texts.map((one) => one.split("\n").length));
  const now = texts[turn % texts.length];
  const lines = Array.from({ length: rows }, (_, r) => [...(now.split("\n")[r] ?? "").toLocaleUpperCase()].slice(0, columns));

  React.useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, []);

  const many = texts.length > 1;
  React.useEffect(() => {
    if (!many || !every || !seen || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const clock = setInterval(() => !document.hidden && setTurn((n) => n + 1), every * 1000);
    return () => clearInterval(clock);
  }, [many, every, seen, held]);

  return (
    <div ref={root} className={cn("@container/board w-full", className)} style={style} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} {...props}>
      <p className="sr-only">{now.replaceAll("\n", ", ")}</p>
      <div aria-hidden className="grid w-fit gap-[0.14em] font-mono font-semibold select-none" style={{ fontSize: `min(${size / 1.5}px, ${100 / (columns * 0.97)}cqw)` }}>
        {lines.map((line, r) => (
          <div key={r} className="flex gap-[0.07em]">
            {Array.from({ length: columns }, (_, c) => (
              <Tile key={c} letter={line[c] ?? " "} wait={c * 28 + r * 90} {...{ flips, pace }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Tile({ letter, wait, flips, pace }: { letter: string; wait: number; flips: number; pace: number }) {
  // React draws the first letter. After that the tile changes its own text, so a turning board costs no renders.
  const [first] = React.useState(letter);
  const shown = React.useRef(letter);
  const tile = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    if (shown.current === letter) return;
    const [above, below, falling, landing] = [...tile.current!.children].map((half) => half as HTMLElement);
    const write = (half: HTMLElement, value: string) => (half.firstElementChild!.textContent = value);
    const settle = (value: string) => {
      shown.current = value;
      [above, below, falling, landing].forEach((half) => write(half, value));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return settle(letter);

    // Real boards only turn one way, so the letters that pass are the ones just before the goal.
    const goal = Math.max(0, RING.indexOf(letter));
    const path = Array.from({ length: Math.max(0, flips - 1) }, (_, i) => RING[(goal - flips + 1 + i + RING.length * 2) % RING.length]);
    let run: Animation | undefined;
    let live = true;
    const fall = async () => {
      await new Promise((done) => setTimeout(done, wait));
      for (const next of [...path, letter]) {
        if (!live) return;
        if (next === shown.current) continue;
        write(above, next);
        write(landing, next);
        falling.style.visibility = "visible";
        run = falling.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-90deg)" }], { duration: pace / 2, easing: "ease-in", fill: "forwards" });
        await run.finished.catch(() => {});
        if (!live) return;
        falling.style.visibility = "hidden";
        run.cancel();
        landing.style.visibility = "visible";
        run = landing.animate([{ transform: "rotateX(90deg)" }, { transform: "rotateX(0deg)" }], { duration: pace / 2, easing: "ease-out" });
        await run.finished.catch(() => {});
        landing.style.visibility = "hidden";
        settle(next);
      }
    };
    void fall();
    return () => {
      live = false;
      run?.cancel();
      falling.style.visibility = landing.style.visibility = "hidden";
      settle(shown.current);
    };
  }, [letter, wait, flips, pace]);

  const half = "absolute inset-x-0 h-[calc(50%-0.5px)] overflow-hidden bg-(--flap,var(--primary))";
  const upper = "top-0 rounded-t-[0.12em] origin-bottom";
  const lower = "bottom-0 rounded-b-[0.12em] origin-top";
  const face = "absolute inset-x-0 grid h-[1.5em] place-items-center leading-none";
  return (
    <span ref={tile} className="relative block h-[1.5em] w-[0.9em] text-(--flap-ink,var(--primary-foreground)) perspective-[5em]">
      <span className={cn(half, upper)}>
        <span className={cn(face, "top-0")}>{first}</span>
      </span>
      <span className={cn(half, lower, "brightness-90")}>
        <span className={cn(face, "bottom-0")}>{first}</span>
      </span>
      <span className={cn(half, upper, "invisible backface-hidden")}>
        <span className={cn(face, "top-0")}>{first}</span>
      </span>
      <span className={cn(half, lower, "invisible brightness-90 backface-hidden")}>
        <span className={cn(face, "bottom-0")}>{first}</span>
      </span>
    </span>
  );
}
