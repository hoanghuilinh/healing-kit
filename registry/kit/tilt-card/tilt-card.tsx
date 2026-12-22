"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface TiltCardProps extends React.ComponentProps<"div"> {
  /** Largest lean, in degrees. */
  maxTilt?: number;
  /** How far the back layer slides, in pixels. */
  travel?: number;
  /** Strength of the light that crosses the surface. */
  glare?: number;
  /** Lean once when the card enters the screen, so touch users discover it. */
  greet?: boolean;
}

/** A card you look into: layers sit behind the frame and shift as it leans. */
export function TiltCard({
  maxTilt = 9,
  travel = 28,
  glare = 0.35,
  greet = true,
  className,
  children,
  ref,
  ...props
}: TiltCardProps) {
  const card = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => card.current!);

  React.useEffect(() => {
    const node = card.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const now = { x: 0, y: 0, vx: 0, vy: 0 };
    const goal = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;
    let greeting: ReturnType<typeof setTimeout>;

    const tick = (time: number) => {
      // Small steps keep the spring steady, however long the screen took.
      const past = Math.min((time - last) / 1000, 0.5);
      const steps = Math.ceil(past / 0.016);
      const dt = past / steps;
      last = time;
      for (let i = 0; i < steps; i++)
        for (const axis of ["x", "y"] as const) {
          const v = axis === "x" ? "vx" : "vy";
          now[v] += ((goal[axis] - now[axis]) * 130 - now[v] * 17) * dt;
          now[axis] += now[v] * dt;
        }
      const settled = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) + Math.abs(now.vx) + Math.abs(now.vy) < 0.002;
      node.style.setProperty("--tilt-x", settled ? `${goal.x}` : now.x.toFixed(4));
      node.style.setProperty("--tilt-y", settled ? `${goal.y}` : now.y.toFixed(4));
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const aim = (x: number, y: number) => {
      goal.x = Math.max(-1, Math.min(1, x));
      goal.y = Math.max(-1, Math.min(1, y));
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const toward = (x: number, y: number) => {
      clearTimeout(greeting);
      const box = node.getBoundingClientRect();
      aim(((x - box.left) / box.width) * 2 - 1, ((y - box.top) / box.height) * 2 - 1);
    };
    const move = (event: PointerEvent) => toward(event.clientX, event.clientY);
    const rest = () => aim(0, 0);
    const focus = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      if (!target.matches(":focus-visible")) return;
      const box = target.getBoundingClientRect();
      toward(box.left + box.width / 2, box.top + box.height / 2);
    };

    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        aim(0.7, -0.5);
        greeting = setTimeout(rest, 650);
      },
      { threshold: 0.6 },
    );
    if (greet) seen.observe(node);

    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", rest);
    node.addEventListener("pointercancel", rest);
    node.addEventListener("focusin", focus);
    node.addEventListener("focusout", rest);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(greeting);
      seen.disconnect();
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", rest);
      node.removeEventListener("pointercancel", rest);
      node.removeEventListener("focusin", focus);
      node.removeEventListener("focusout", rest);
    };
  }, [greet]);

  return (
    <div ref={card} className={cn("relative aspect-3/4 w-72 touch-pan-y", className)} {...props}>
      <div
        className="absolute inset-0 isolate overflow-hidden rounded-[inherit] shadow-[calc(var(--tilt-x,0)*-18px)_calc(var(--tilt-y,0)*-14px+18px)_40px_-18px_rgb(0_0_0/0.45)] will-change-transform"
        style={
          {
            "--tilt-travel": `${travel}px`,
            transform: `perspective(900px) rotateX(calc(var(--tilt-y, 0) * ${-maxTilt}deg)) rotateY(calc(var(--tilt-x, 0) * ${maxTilt}deg))`,
          } as React.CSSProperties
        }
      >
        {children}
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-1/2 bg-[radial-gradient(closest-side,rgb(255_255_255/0.55),transparent)] mix-blend-soft-light"
          style={{
            opacity: glare,
            transform: "translate(calc(var(--tilt-x, 0) * 30%), calc(var(--tilt-y, 0) * 30%))",
          }}
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] inset-ring inset-ring-white/20" />
      </div>
    </div>
  );
}

export interface TiltLayerProps extends React.ComponentProps<"div"> {
  /** 0 sits on the surface, 1 is the far wall. Negative values float toward the viewer. */
  depth?: number;
}

/** One plane inside a TiltCard. Order layers from back to front. */
export function TiltLayer({ depth = 0, className, style, ...props }: TiltLayerProps) {
  return (
    <div
      className={cn("absolute inset-0", className)}
      style={{
        // Far layers are drawn slightly larger, so their edges never show.
        transform: `translate(calc(var(--tilt-x, 0) * ${depth} * var(--tilt-travel)), calc(var(--tilt-y, 0) * ${depth} * var(--tilt-travel))) scale(${1 + Math.max(0, depth) * 0.22})`,
        ...style,
      }}
      {...props}
    />
  );
}
