"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface LensZoomProps extends Omit<React.ComponentProps<"div">, "children"> {
  src: string;
  alt: string;
  /** Larger file for inside the lens. */
  srcLarge?: string;
  /** How much bigger things look through the lens. */
  zoom?: number;
  /** Lens width, in pixels. */
  size?: number;
  /** Where the lens rests, from 0 to 1 across and down. */
  rest?: [number, number];
}

/** A magnifying glass over a picture. On touch it floats above the finger, so the hand never hides the detail. */
export function LensZoom({ src, alt, srcLarge, zoom = 2.5, size = 180, rest = [0.68, 0.4], className, ref, ...props }: LensZoomProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const glass = React.useRef<HTMLDivElement>(null);
  const goal = React.useRef({ x: rest[0], y: rest[1] });
  const go = React.useRef<(x: number, y: number) => void>(() => {});
  const [level, setLevel] = React.useState(1);
  const power = zoom * level;
  const [restX, restY] = rest;

  React.useEffect(() => {
    const box = root.current!;
    const lens = glass.current!;
    const picture = lens.firstElementChild as HTMLElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const at = { ...goal.current };
    let frame = 0;
    let last = 0;

    const paint = () => {
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      const x = at.x * w;
      const y = at.y * h;
      lens.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`;
      picture.style.width = `${w * power}px`;
      picture.style.height = `${h * power}px`;
      picture.style.transform = `translate(${size / 2 - x * power}px, ${size / 2 - y * power}px)`;
    };
    const tick = (now: number) => {
      const ease = still ? 1 : 1 - Math.exp(-(now - last) / 60);
      last = now;
      at.x += (goal.current.x - at.x) * ease;
      at.y += (goal.current.y - at.y) * ease;
      const near = Math.abs(goal.current.x - at.x) + Math.abs(goal.current.y - at.y) < 0.0005;
      if (near) Object.assign(at, goal.current);
      paint();
      frame = near ? 0 : requestAnimationFrame(tick);
    };
    go.current = (x, y) => {
      goal.current = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(paint);
    resize.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [size, power]);

  const follow = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse" && !event.buttons) return;
    const box = event.currentTarget.getBoundingClientRect();
    const lift = event.pointerType === "mouse" ? 0 : size * 0.7;
    go.current((event.clientX - box.left) / box.width, (event.clientY - lift - box.top) / box.height);
  };

  return (
    <div
      ref={root}
      role="slider"
      tabIndex={0}
      aria-label={`Magnifier over: ${alt}`}
      aria-valuemin={1}
      aria-valuemax={3}
      aria-valuenow={level}
      aria-valuetext={`${power.toFixed(1)} times. Arrow keys move, plus and minus zoom.`}
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerLeave={(event) => event.pointerType === "mouse" && go.current(restX, restY)}
      onKeyDown={(event) => {
        const step = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[event.key];
        if (step) go.current(goal.current.x + step[0], goal.current.y + step[1]);
        else if (event.key === "+" || event.key === "=") setLevel((n) => Math.min(3, n + 0.25));
        else if (event.key === "-") setLevel((n) => Math.max(1, n - 0.25));
        else return;
        event.preventDefault();
      }}
      className={cn("relative cursor-none touch-none overflow-hidden outline-none select-none focus-visible:ring-4 focus-visible:ring-ring", className)}
      {...props}
    >
      <img src={src} alt={alt} draggable={false} className="size-full object-cover" />
      <div
        ref={glass}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 overflow-hidden rounded-full bg-background shadow-[0_18px_40px_-8px_rgb(0_0_0/0.45)]"
        style={{ width: size, height: size }}
      >
        <img src={srcLarge ?? src} alt="" draggable={false} className="absolute top-0 left-0 max-w-none origin-top-left object-cover" />
        <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_3px_#fff,inset_0_0_24px_rgb(0_0_0/0.35)]" />
      </div>
    </div>
  );
}
