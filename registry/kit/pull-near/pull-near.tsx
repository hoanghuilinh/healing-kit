"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface PullNearProps extends React.ComponentProps<"span"> {
  /** One button or link. Anything inside it marked `data-pull` moves a little further, so the label seems to float. */
  children: React.ReactNode;
  /** How far from its edge the pointer already pulls, in pixels. */
  reach?: number;
  /** How much of the way it comes, from 0 to 1. It never goes further than about a fifth of its height, so it stays clear of its neighbors. */
  pull?: number;
  /** How much it stretches while it is pulled, from 0 to 1. */
  stretch?: number;
}

/** Makes a button lean toward the pointer, stretch like dough, and wobble back when you leave. */
export function PullNear({ ref, children, reach = 70, pull = 0.35, stretch = 0.5, className, ...props }: PullNearProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const body = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const [host, drop] = [root.current!, body.current!];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const now = { x: 0, y: 0, vx: 0, vy: 0 };
    let goal = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;

    const paint = () => {
      const away = Math.hypot(now.x, now.y);
      const angle = Math.atan2(now.y, now.x);
      // Longer along the pull and thinner across it, so it keeps its weight.
      const long = 1 + Math.min(0.35, (away / Math.max(40, host.offsetWidth)) * stretch);
      drop.style.transform = away < 0.05 ? "" : `translate(${now.x.toFixed(2)}px, ${now.y.toFixed(2)}px) rotate(${angle.toFixed(4)}rad) scale(${long.toFixed(4)}, ${(1 / long).toFixed(4)}) rotate(${(-angle).toFixed(4)}rad)`;
      // Labels undo the stretch, so letters keep their shape.
      for (const part of drop.querySelectorAll<HTMLElement>("[data-pull]")) part.style.transform = away < 0.05 ? "" : `rotate(${angle.toFixed(4)}rad) scale(${(1 / long).toFixed(4)}, ${long.toFixed(4)}) rotate(${(-angle).toFixed(4)}rad) translate(${(now.x * 0.35).toFixed(2)}px, ${(now.y * 0.35).toFixed(2)}px)`;
    };
    const step = (time: number) => {
      // Small fixed steps, so the wobble is the same on every screen, and as quick on a slow one.
      let left = Math.min(500, time - last) / 1000;
      last = time;
      while (left > 0) {
        const by = Math.min(left, 1 / 120);
        now.vx += ((goal.x - now.x) * 260 - now.vx * 15) * by;
        now.vy += ((goal.y - now.y) * 260 - now.vy * 15) * by;
        now.x += now.vx * by;
        now.y += now.vy * by;
        left -= by;
      }
      const still = Math.hypot(goal.x - now.x, goal.y - now.y) < 0.05 && Math.hypot(now.vx, now.vy) < 0.5;
      if (still) Object.assign(now, goal, { vx: 0, vy: 0 });
      paint();
      frame = still ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || calm.matches) return;
      const box = host.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
      const out = Math.hypot(Math.max(0, Math.abs(x) - box.width / 2), Math.max(0, Math.abs(y) - box.height / 2));
      const near = out < reach;
      if (!near && !goal.x && !goal.y) return;
      // The pull fades toward the edge of its reach, so it never snaps on.
      const hold = near ? pull * (1 - (out / reach) ** 2) : 0;
      const far = Math.hypot(x, y) * hold;
      const most = box.height * 0.22;
      const ease = far ? (hold * most * Math.tanh(far / most)) / far : 0;
      goal = { x: x * ease, y: y * ease };
      wake();
    };
    const leave = () => {
      goal = { x: 0, y: 0 };
      wake();
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", leave, { passive: true });
    calm.addEventListener("change", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", leave);
      calm.removeEventListener("change", leave);
    };
  }, [reach, pull, stretch]);

  return (
    <span ref={root} className={cn("inline-block", className)} {...props}>
      <span ref={body} className="block transition-[scale] duration-200 ease-out active:scale-95 motion-reduce:transition-none">
        {children}
      </span>
    </span>
  );
}
