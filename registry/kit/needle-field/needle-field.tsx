"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface NeedleFieldProps extends React.ComponentProps<"div"> {
  /** Space between needles, in pixels. */
  gap?: number;
  /** Length of a needle, as a share of the gap. */
  length?: number;
  /** How far the pointer pulls, in pixels. */
  reach?: number;
  /** Speed of the slow current that moves them when nobody is there. 0 holds them still. */
  drift?: number;
  /** How firmly they turn, from 0 to 1. Low values swing past and come back. */
  grip?: number;
}

/** A field of compass needles. They follow a slow current until your pointer comes by, and then they follow you. */
export function NeedleField({ ref, gap = 30, length = 0.62, reach = 220, drift = 1, grip = 0.4, className, children, ...props }: NeedleFieldProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const canvas = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const node = host.current!;
    const board = canvas.current!;
    const pen = board.getContext("2d")!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0, pull: 0, goal: 0 };
    let [wide, tall, columns, rows] = [0, 0, 0, 0];
    let [angles, speeds] = [new Float32Array(), new Float32Array()];
    let [frame, last, time] = [0, 0, 0];
    let seen = true;
    let ink = "";

    /** Where the current points at one spot, in radians. */
    const flow = (x: number, y: number) => Math.sin(x * 0.0042 + time * 0.21) * 1.5 + Math.cos(y * 0.0056 - time * 0.16 + x * 0.0013) * 1.4 - 0.5;

    const draw = () => {
      pen.clearRect(0, 0, wide, tall);
      pen.strokeStyle = pen.fillStyle = ink;
      pen.lineCap = "round";
      const half = (gap * length) / 2;
      // Needles share a few strengths, so the whole field takes a handful of strokes.
      const levels = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < angles.length; i++) {
        const x = ((i % columns) + 0.5) * gap - (columns * gap - wide) / 2;
        const y = (Math.floor(i / columns) + 0.5) * gap - (rows * gap - tall) / 2;
        const near = pointer.pull * Math.max(0, 1 - Math.hypot(pointer.x - x, pointer.y - y) / reach);
        const [c, s] = [Math.cos(angles[i]) * half, Math.sin(angles[i]) * half];
        const path = levels[Math.min(4, Math.round(near * 5))];
        path.moveTo(x - c, y - s);
        path.lineTo(x + c, y + s);
      }
      levels.forEach((path, i) => {
        pen.globalAlpha = 0.2 + i * 0.2;
        pen.lineWidth = 1.25 + i * 0.3;
        pen.stroke(path);
      });
    };
    const aim = (i: number) => {
      const x = ((i % columns) + 0.5) * gap - (columns * gap - wide) / 2;
      const y = (Math.floor(i / columns) + 0.5) * gap - (rows * gap - tall) / 2;
      const [dx, dy] = [pointer.x - x, pointer.y - y];
      const near = pointer.pull * Math.max(0, 1 - Math.hypot(dx, dy) / reach);
      const base = flow(x, y);
      if (!near) return base;
      const pull = Math.min(1, near * 2.4);
      // Blend directions, not numbers, so a needle never takes the long way round.
      return Math.atan2(Math.sin(base) * (1 - pull) + (dy / (Math.hypot(dx, dy) || 1)) * pull, Math.cos(base) * (1 - pull) + (dx / (Math.hypot(dx, dy) || 1)) * pull);
    };
    const step = (now: number) => {
      const by = Math.min(500, Math.max(0, now - last)) / 1000;
      const steps = Math.ceil(by / 0.02);
      last = now;
      time += by * drift;
      pointer.pull += (pointer.goal - pointer.pull) * Math.min(1, by * 7);
      let stir = Math.abs(pointer.goal - pointer.pull) > 0.01;
      const hold = 7 + grip * 20;
      for (let i = 0; i < angles.length; i++) {
        // A needle has two ends, so half a turn is as far as it ever needs to go.
        let off = (aim(i) - angles[i]) % Math.PI;
        if (off > Math.PI / 2) off -= Math.PI;
        if (off < -Math.PI / 2) off += Math.PI;
        for (let k = 0; k < steps; k++) {
          speeds[i] += (off * 130 - speeds[i] * hold) * (by / steps);
          angles[i] += speeds[i] * (by / steps);
          off -= speeds[i] * (by / steps);
        }
        if (Math.abs(speeds[i]) > 0.01) stir = true;
      }
      draw();
      frame = drift > 0 || stir ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!seen || document.hidden) return;
      if (calm.matches) return draw();
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const fit = () => {
      const sharp = Math.min(2, window.devicePixelRatio);
      [wide, tall] = [node.clientWidth, node.clientHeight];
      board.width = wide * sharp;
      board.height = tall * sharp;
      pen.scale(sharp, sharp);
      columns = Math.ceil(wide / gap) + 1;
      rows = Math.ceil(tall / gap) + 1;
      angles = new Float32Array(columns * rows);
      speeds = new Float32Array(columns * rows);
      for (let i = 0; i < angles.length; i++) angles[i] = aim(i);
      draw();
    };
    const color = () => {
      ink = getComputedStyle(node).color;
      draw();
    };
    const move = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.goal = 1;
      if (!frame) wake();
    };
    const leave = () => {
      pointer.goal = 0;
      if (!frame) wake();
    };

    ink = getComputedStyle(node).color;
    const resize = new ResizeObserver(() => {
      fit();
      wake();
    });
    resize.observe(node);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      wake();
    });
    watch.observe(node);
    // The ink follows the text color, also when the theme changes.
    const theme = new MutationObserver(color);
    theme.observe(document.documentElement, { attributeFilter: ["class", "data-theme", "style"] });
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerdown", move);
    node.addEventListener("pointerleave", leave);
    calm.addEventListener("change", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      theme.disconnect();
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerdown", move);
      node.removeEventListener("pointerleave", leave);
      calm.removeEventListener("change", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [gap, length, reach, drift, grip]);

  return (
    <div ref={host} className={cn("relative isolate overflow-hidden", className)} {...props}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  );
}
