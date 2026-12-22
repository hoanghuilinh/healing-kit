"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface LetterSwapProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** Words to go through, in order. */
  words: string[];
  /** Milliseconds each word stays. */
  hold?: number;
  /** Milliseconds a change takes. */
  duration?: number;
  /** Milliseconds between one letter and the next. */
  stagger?: number;
}

/** A word that turns into the next one. Letters they share travel to their new place, the rest trade in and out. */
export function LetterSwap({ words, hold = 2200, duration = 600, stagger = 22, className, ...props }: LetterSwapProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  const [index, setIndex] = React.useState(0);
  const spots = React.useRef(new Map<string, number>());
  const width = React.useRef(0);
  const word = words[index % words.length] ?? "";

  // A letter is the same one when it is the same character, counted from the left.
  const letters = React.useMemo(() => {
    const seen: Record<string, number> = {};
    return Array.from(word.normalize("NFC")).map((char) => ({ char, id: `${char}${(seen[char] = (seen[char] ?? 0) + 1)}` }));
  }, [word]);

  React.useEffect(() => {
    const node = root.current!;
    if (words.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    let paused = false;
    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    seen.observe(node);
    const pause = (event: PointerEvent) => (paused = event.type === "pointerenter");
    node.addEventListener("pointerenter", pause);
    node.addEventListener("pointerleave", pause);
    const timer = setInterval(() => visible && !paused && !document.hidden && setIndex((n) => (n + 1) % words.length), hold + duration);
    return () => {
      clearInterval(timer);
      seen.disconnect();
      node.removeEventListener("pointerenter", pause);
      node.removeEventListener("pointerleave", pause);
    };
  }, [words.length, hold, duration]);

  React.useLayoutEffect(() => {
    const node = root.current!;
    const live = Array.from(node.querySelectorAll<HTMLElement>("[data-letter]"));
    const before = spots.current;
    const next = new Map(live.map((el) => [el.dataset.letter!, el.offsetLeft]));
    const size = node.offsetWidth;
    const from = width.current;
    spots.current = next;
    width.current = size;
    if (!before.size || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ease = "cubic-bezier(0.3, 0.9, 0.2, 1)";
    const running: Animation[] = [node.animate([{ width: `${from}px` }, { width: `${size}px` }], { duration, easing: ease })];
    live.forEach((el, i) => {
      const was = before.get(el.dataset.letter!);
      const timing = { duration, delay: i * stagger, easing: ease, fill: "backwards" as const };
      running.push(
        was === undefined
          ? el.animate([{ transform: "translateY(0.7em)", opacity: 0 }, { transform: "none", opacity: 1 }], { ...timing, delay: duration * 0.2 + i * stagger })
          : el.animate([{ transform: `translateX(${was - el.offsetLeft}px)` }, { transform: "none" }], timing),
      );
    });
    const ghosts = [...before].filter(([id]) => !next.has(id)).map(([id, left]) => {
      const ghost = document.createElement("span");
      ghost.textContent = id[0] === " " ? "\u00a0" : Array.from(id)[0];
      ghost.style.cssText = `position:absolute;top:0;left:${left}px`;
      ghost.ariaHidden = "true";
      node.append(ghost);
      ghost.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-0.6em)", opacity: 0 }], { duration: duration * 0.35, easing: "ease-in", fill: "forwards" }).onfinish = () => ghost.remove();
      return ghost;
    });
    return () => {
      ghosts.forEach((ghost) => ghost.remove());
      running.forEach((animation) => animation.cancel());
    };
  }, [letters, duration, stagger]);

  return (
    <span className={cn("inline-block", className)} {...props}>
      <span className="sr-only">{words[0]}</span>
      <span ref={root} aria-hidden className="relative inline-block whitespace-nowrap">
        {letters.map(({ char, id }) => (
          <span key={id} data-letter={id} className="inline-block whitespace-pre">
            {char}
          </span>
        ))}
      </span>
    </span>
  );
}
