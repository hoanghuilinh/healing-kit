"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SingAlongProps extends Omit<React.ComponentProps<"p">, "children"> {
  text: string;
  /** Where in the window the first word gets its turn, from 0 at the top to 1 at the bottom. */
  from?: number;
  /** Where the last word gets its turn. */
  to?: number;
  /** How high the ball jumps, in letters. */
  hop?: number;
  /** Shows the ball. Without it the words just fill in. */
  ball?: boolean;
}

interface Spot {
  x: number;
  y: number;
}

/** Text you read by scrolling. A ball hops from word to word, like the ones under old song lyrics. */
export function SingAlong({ ref, text, from = 0.72, to = 0.4, hop = 0.6, ball = true, className, ...props }: SingAlongProps) {
  const root = React.useRef<HTMLParagraphElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const dot = React.useRef<HTMLSpanElement>(null);
  const words = text.split(/\s+/).filter(Boolean);
  const count = words.length;

  React.useEffect(() => {
    const host = root.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nodes = Array.from(host.querySelectorAll<HTMLElement>("[data-word]"));
    let spots: Spot[] = [];
    let size = 16;
    let now = -1;
    let goal = -1;
    let frame = 0;
    let last = 0;
    let inked = -2;

    const measure = () => {
      const home = host.getBoundingClientRect();
      size = parseFloat(getComputedStyle(host).fontSize);
      spots = nodes.map((node) => {
        const box = node.getBoundingClientRect();
        return { x: box.left - home.left + box.width / 2, y: box.top - home.top + box.height / 2 - size * 0.62 };
      });
    };
    const paint = () => {
      const at = Math.floor(now + 0.02);
      if (at !== inked) {
        nodes.forEach((node, i) => node.toggleAttribute("data-sung", i <= at));
        inked = at;
      }
      if (!dot.current || !spots.length) return;
      // Before the first word the ball waits above it, and after the last it rests there.
      const one = spots[Math.max(0, Math.min(count - 1, at))];
      const two = spots[Math.max(0, Math.min(count - 1, at + 1))];
      const part = now < 0 ? 0 : Math.min(1, Math.max(0, now - at));
      const far = Math.min(1.8, 0.5 + Math.hypot(two.x - one.x, two.y - one.y) / size / 5);
      const lift = Math.sin(part * Math.PI) * hop * size * far;
      // It lands soft: flat for a moment on each word.
      const land = 1 - Math.min(1, Math.min(part, 1 - part) * 9);
      dot.current.style.transform = `translate(${(one.x + (two.x - one.x) * part).toFixed(1)}px, ${(one.y + (two.y - one.y) * part - lift).toFixed(1)}px) scale(${(1 + land * 0.18).toFixed(3)}, ${(1 - land * 0.22).toFixed(3)})`;
      dot.current.style.opacity = "1";
    };
    const step = (time: number) => {
      const by = Math.min(1000, time - last) / 1000;
      last = time;
      now += (goal - now) * (1 - Math.exp(-by * 10));
      const there = Math.abs(goal - now) < 0.004;
      if (there) now = goal;
      paint();
      frame = there ? 0 : requestAnimationFrame(step);
    };
    const read = (jump = false) => {
      const box = host.getBoundingClientRect();
      const tall = window.innerHeight;
      // The first word starts when the top of the text gets to `from`, the last one ends when its bottom gets to `to`.
      const way = box.height + (from - to) * tall;
      const share = Math.min(1, Math.max(0, (from * tall - box.top) / way));
      goal = share * count - 1;
      if (calm.matches) goal = count - 1;
      if (jump || calm.matches) {
        now = goal;
        paint();
      } else if (!frame && Math.abs(goal - now) > 0.004) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };
    const listen = () => read();
    const resize = new ResizeObserver(() => {
      measure();
      read(true);
    });
    resize.observe(host);
    window.addEventListener("scroll", listen, { passive: true, capture: true });
    window.addEventListener("resize", listen);
    calm.addEventListener("change", listen);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", listen, { capture: true });
      window.removeEventListener("resize", listen);
      calm.removeEventListener("change", listen);
    };
  }, [text, count, from, to, hop, ball]);

  return (
    <p ref={root} className={cn("relative isolate text-4xl leading-[1.9] font-semibold tracking-tight", className)} {...props}>
      {words.map((word, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          <span data-word className="text-muted-foreground transition-colors duration-300 data-sung:text-foreground motion-reduce:text-foreground motion-reduce:transition-none">
            {word}
          </span>
        </React.Fragment>
      ))}
      {ball && <span ref={dot} aria-hidden className="pointer-events-none absolute top-0 -z-10 left-0 -mt-[0.3em] -ml-[0.13em] size-[0.26em] origin-bottom rounded-full bg-(--ball,#ee6832) opacity-0 motion-reduce:hidden" />}
    </p>
  );
}
