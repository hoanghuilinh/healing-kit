"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface RadioCheckProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** Plain text. When it changes, the new words come through the static of the old ones. */
  children: string;
  /** What sets it off: coming into view, being pointed at, or both. */
  on?: "view" | "hover" | "both";
  /** Milliseconds until the whole line is clear. */
  duration?: number;
  /** Where it clears up first. */
  order?: "start" | "center" | "random";
  /** Characters to use as static. Without it, letters stand in for letters and digits for digits. */
  noise?: string;
}

/** Static is about as wide as the letter it stands in for, so a word keeps its shape while it is still unreadable. */
const alike = (char: string) => {
  if (/\d/.test(char)) return "0123456789";
  if (!/\p{L}/u.test(char)) return ".:;'-";
  if (/\p{Lu}/u.test(char)) return /[IJL]/.test(char) ? "IJLT" : /[MWOQ]/.test(char) ? "MWOQG" : "ABCDEFHKNPRSUVXYZ";
  return /[iljtfr]/.test(char) ? "iljtfr" : /[mw]/.test(char) ? "mw" : "aceonsuvxzbdhkgpqy";
};
const pick = (from: string) => from[Math.floor(Math.random() * from.length)];

/** Words that come in over a bad line and clear up letter by letter. The layout never moves, however wild the static gets. */
export function RadioCheck({ ref, children: text, on = "both", duration = 900, order = "start", noise, className, ...props }: RadioCheckProps) {
  const host = React.useRef<HTMLSpanElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const play = React.useRef<(from?: string) => void>(() => {});
  const said = React.useRef(text);

  React.useEffect(() => {
    const node = host.current!;
    const [real, air] = Array.from(node.children) as HTMLElement[];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      air.replaceChildren();
      real.style.opacity = "";
    };
    play.current = (from) => {
      stop();
      if (calm.matches || document.hidden) return;
      // The static lies over the real letters, each on the exact spot of the one it hides.
      const box = node.getBoundingClientRect();
      const zoom = box.width / node.offsetWidth || 1;
      const letters = real.firstChild;
      if (!letters) return;
      const range = document.createRange();
      const chars = Array.from((letters.textContent ?? "").matchAll(/\S/gu));
      const old = from?.replace(/\s/g, "") ?? "";
      const cells = chars.map((match, i) => {
        range.setStart(letters, match.index);
        range.setEnd(letters, match.index + match[0].length);
        const spot = range.getBoundingClientRect();
        const cell = document.createElement("span");
        cell.style.cssText = `position:absolute;left:${(spot.left + spot.width / 2 - box.left) / zoom}px;top:${(spot.top - box.top) / zoom}px;line-height:${spot.height / zoom}px;translate:-50%`;
        const along = i / Math.max(1, chars.length - 1);
        const turn = order === "start" ? along : order === "center" ? Math.abs(along - 0.5) * 2 : Math.random();
        const start = from === undefined ? 0 : turn * 0.3 * duration;
        return { cell, char: match[0], was: old[i] ?? "", start, end: start + (0.18 + turn * (from === undefined ? 0.72 : 0.42) + Math.random() * 0.1) * duration, next: 0, done: false };
      });
      air.replaceChildren(...cells.map(({ cell }) => cell));
      real.style.opacity = "0";
      const began = performance.now();
      const step = (now: number) => {
        const past = now - began;
        let left = 0;
        for (const one of cells) {
          if (one.done) continue;
          left++;
          if (past >= one.end) {
            one.cell.textContent = one.char;
            one.cell.style.opacity = "";
            one.done = true;
          } else if (past < one.start) one.cell.textContent = one.was;
          else if (past >= one.next) {
            one.cell.textContent = pick(noise || alike(one.char));
            one.cell.style.opacity = String(0.35 + Math.random() * 0.35);
            one.next = past + 35 + Math.random() * 45;
          }
        }
        if (left) frame = requestAnimationFrame(step);
        else stop();
      };
      frame = requestAnimationFrame(step);
    };

    const again = () => play.current();
    // Inside a link or a button, the whole of it counts.
    const zone = node.closest("a, button") ?? node;
    if (on !== "view") {
      zone.addEventListener("pointerenter", again);
      zone.addEventListener("focus", again);
    }
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        // Letters are measured, so the font has to be there.
        document.fonts.ready.then(() => node.isConnected && again());
      },
      { threshold: 0.6 },
    );
    if (on !== "hover") seen.observe(node);
    return () => {
      stop();
      seen.disconnect();
      zone.removeEventListener("pointerenter", again);
      zone.removeEventListener("focus", again);
    };
  }, [on, duration, order, noise]);

  React.useEffect(() => {
    if (said.current !== text) play.current(said.current);
    said.current = text;
  }, [text]);

  return (
    <span ref={host} className={cn("relative inline-block", className)} {...props}>
      <span>{text}</span>
      <span aria-hidden className="pointer-events-none select-none" />
    </span>
  );
}
