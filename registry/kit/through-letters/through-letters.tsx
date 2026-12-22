"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ThroughLettersProps extends Omit<React.ComponentProps<"p">, "children"> {
  text: string;
  /** What is behind the letters. With more than one, they take turns. */
  images: string[];
  /** Seconds each picture stays. 0 leaves the first one. */
  every?: number;
  /** How far the view moves with the pointer, from 0 to 1. */
  depth?: number;
  /** How much closer than the letters the picture is. */
  zoom?: number;
}

/** Words cut out like windows. The view behind them moves as you do. */
export function ThroughLetters({ ref, text, images, every = 6, depth = 0.6, zoom = 1.35, className, style, ...props }: ThroughLettersProps) {
  const root = React.useRef<HTMLParagraphElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [turn, setTurn] = React.useState(0);
  const now = turn % images.length;

  React.useEffect(() => {
    const host = root.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let seen = false;
    let frame = 0;
    let last = 0;
    let clock = 0;
    let shown = 0;
    let goal: { x: number; y: number } | null = null;
    const at = { x: 0.5, y: 0.5 };

    const step = (time: number) => {
      const by = Math.min(1000, time - last) / 1000;
      last = time;
      clock += by;
      // Nobody around: the view sways a little by itself.
      const to = goal ?? { x: 0.5 + Math.sin(clock * 0.45) * 0.32, y: 0.5 + Math.sin(clock * 0.31 + 1) * 0.25 };
      const ease = 1 - Math.exp(-by * (goal ? 5 : 1.2));
      at.x += (to.x - at.x) * ease;
      at.y += (to.y - at.y) * ease;
      host.style.setProperty("--x", `${(50 + (at.x - 0.5) * 100 * depth).toFixed(2)}%`);
      host.style.setProperty("--y", `${(50 + (at.y - 0.5) * 100 * depth).toFixed(2)}%`);
      if (every > 0 && (shown += by) >= every) {
        shown = 0;
        setTurn((was) => was + 1);
      }
      frame = requestAnimationFrame(step);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (!seen || calm.matches || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const near = event.pointerType === "mouse" && event.clientY > box.top - 200 && event.clientY < box.bottom + 200;
      const hold = (value: number) => Math.max(0, Math.min(1, value));
      goal = near ? { x: hold((event.clientX - box.left) / box.width), y: hold((event.clientY - box.top) / box.height) } : null;
    };
    const leave = () => (goal = null);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      sync();
    });
    watch.observe(host);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", sync);
      calm.removeEventListener("change", sync);
    };
  }, [every, depth]);

  return (
    <p ref={root} className={cn("relative grid text-[clamp(4rem,22vw,17rem)] leading-[0.95] font-extrabold tracking-[-0.05em]", className)} style={style} {...props}>
      {images.map((src, i) => (
        <span
          key={src}
          aria-hidden={i > 0 || undefined}
          className={cn(
            "col-start-1 row-start-1 -mx-[0.06em] -my-[0.12em] bg-clip-text px-[0.06em] py-[0.12em] text-transparent transition-opacity duration-1200 ease-in-out motion-reduce:transition-none forced-colors:text-[CanvasText]",
            i !== now && "opacity-0",
          )}
          style={{ backgroundImage: `url("${src}")`, backgroundSize: `${zoom * 100}% auto`, backgroundPosition: "var(--x, 50%) var(--y, 50%)" }}
        >
          {text}
        </span>
      ))}
    </p>
  );
}
