"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface WordWheelProps extends Omit<React.ComponentProps<"span">, "children"> {
  words: string[];
  /** Seconds each word stays in front. */
  every?: number;
  /** Times it goes around before it rests on the last word. 0 keeps it turning. */
  rounds?: number;
  /** Milliseconds for one turn of the wheel. */
  duration?: number;
  /** Show the words before and after, as on a real wheel. */
  neighbors?: boolean;
}

const EASE = "cubic-bezier(0.3, 1.25, 0.4, 1)";

/** Words on a wheel inside your sentence. The line makes room for each one, and it comes to rest by itself. */
export function WordWheel({ ref, words, every = 1.8, rounds = 2, duration = 650, neighbors = true, className, style, ...props }: WordWheelProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [at, setAt] = React.useState(0);
  const [seen, setSeen] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const width = React.useRef(0);
  const count = words.length;
  const last = rounds ? rounds * count - 1 : Infinity;

  React.useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, []);

  React.useEffect(() => {
    if (!seen || held || at >= last || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const clock = setTimeout(() => setAt(at + 1), every * 1000);
    return () => clearTimeout(clock);
  }, [at, seen, held, last, count, every]);

  // The word in front sets the width. The rest of the line glides to its new place.
  React.useLayoutEffect(() => {
    const node = root.current!;
    const next = node.getBoundingClientRect().width;
    const from = width.current;
    width.current = next;
    if (!from || Math.abs(from - next) < 1) return;
    const glide = node.animate([{ width: `${from}px` }, { width: `${next}px` }], { duration, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)" });
    return () => glide.cancel();
  }, [at, duration]);

  const near = neighbors ? 2 : 1;
  return (
    <span
      ref={root}
      className={cn("relative inline-block align-baseline whitespace-nowrap", neighbors && "my-[1.1em]", className)}
      style={style}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      {...props}
    >
      <span className="sr-only">{words.join(", ")}</span>
      <span aria-hidden className="invisible">
        {words[at % count]}
      </span>
      <span aria-hidden className="absolute inset-0 transform-3d">
        {Array.from({ length: near * 2 + 1 }, (_, i) => at + i - near)
          .filter((n) => n >= 0 || rounds === 0 || neighbors)
          .map((n) => {
            const off = n - at;
            const shown = Math.abs(off) <= (neighbors ? 1 : 0);
            return (
              <span
                key={n}
                className="absolute top-0 left-0 origin-left motion-reduce:transition-none!"
                style={{
                  transform: `perspective(26em) translateZ(-1.62em) rotateX(${off * -38}deg) translateZ(1.62em)`,
                  opacity: off === 0 ? 1 : shown ? 0.16 : 0,
                  transition: `transform ${duration}ms ${EASE}, opacity ${duration * 0.7}ms ease-out`,
                }}
              >
                {words[((n % count) + count) % count]}
              </span>
            );
          })}
      </span>
    </span>
  );
}
