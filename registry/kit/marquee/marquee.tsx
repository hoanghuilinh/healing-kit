"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface MarqueeProps extends React.ComponentProps<"div"> {
  /** Travel speed in pixels per second. Stays the same however much you put in. */
  speed?: number;
  direction?: "left" | "right" | "up" | "down";
  /** Space between items, in pixels. */
  gap?: number;
  /** Speed while hovered, as a share of normal. 0 stops, 1 ignores the pointer. */
  hoverSpeed?: number;
  /** Width of the soft edges, in percent. */
  fade?: number;
}

/** An endless row that eases to a stop when you reach for it. */
export function Marquee({
  speed = 40,
  direction = "left",
  gap = 16,
  hoverSpeed = 0,
  fade = 10,
  className,
  style,
  children,
  ref,
  ...props
}: MarqueeProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const track = React.useRef<HTMLDivElement>(null);
  const [copies, setCopies] = React.useState(2);
  React.useImperativeHandle(ref, () => root.current!);
  const vertical = direction === "up" || direction === "down";

  React.useEffect(() => {
    const box = root.current;
    const row = track.current;
    const first = row?.firstElementChild as HTMLElement | null;
    if (!box || !row || !first) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motion: Animation | undefined;
    let frame = 0;
    let rate = 1;
    let hovered = false;
    let focused = false;
    let visible = true;

    const build = () => {
      const length = (vertical ? first.offsetHeight : first.offsetWidth) + gap;
      const room = vertical ? box.offsetHeight : box.offsetWidth;
      if (length <= gap) return;
      setCopies(Math.min(12, Math.ceil(room / length) + 1));
      const progress = motion?.effect?.getComputedTiming().progress ?? 0;
      motion?.cancel();
      motion = undefined;
      if (still.matches || speed <= 0) return;
      const axis = vertical ? "Y" : "X";
      const path = [`translate${axis}(0)`, `translate${axis}(${-length}px)`];
      if (direction === "right" || direction === "down") path.reverse();
      const duration = (length / speed) * 1000;
      motion = row.animate({ transform: path }, { duration, iterations: Infinity });
      motion.currentTime = progress * duration;
      motion.playbackRate = rate;
      if (!visible) motion.pause();
    };
    const ease = () => {
      const goal = focused ? 0 : hovered ? hoverSpeed : 1;
      rate += (goal - rate) * 0.09;
      const done = Math.abs(goal - rate) < 0.01;
      if (done) rate = goal;
      motion?.updatePlaybackRate(rate);
      frame = done ? 0 : requestAnimationFrame(ease);
    };
    const nudge = () => {
      frame ||= requestAnimationFrame(ease);
    };
    const enter = () => ((hovered = true), nudge());
    const leave = () => ((hovered = false), nudge());
    const focus = () => ((focused = true), nudge());
    const blur = () => ((focused = false), nudge());

    const resize = new ResizeObserver(build);
    resize.observe(box);
    resize.observe(first);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) motion?.play();
      else motion?.pause();
    });
    seen.observe(box);
    still.addEventListener("change", build);
    box.addEventListener("pointerenter", enter);
    box.addEventListener("pointerleave", leave);
    box.addEventListener("focusin", focus);
    box.addEventListener("focusout", blur);
    return () => {
      cancelAnimationFrame(frame);
      motion?.cancel();
      resize.disconnect();
      seen.disconnect();
      still.removeEventListener("change", build);
      box.removeEventListener("pointerenter", enter);
      box.removeEventListener("pointerleave", leave);
      box.removeEventListener("focusin", focus);
      box.removeEventListener("focusout", blur);
    };
  }, [speed, direction, vertical, gap, hoverSpeed]);

  const mask = `linear-gradient(to ${vertical ? "bottom" : "right"}, transparent, #000 ${fade}%, #000 ${100 - fade}%, transparent)`;
  return (
    <div
      ref={root}
      // Focus stops the row, so keyboard users can pause it and scroll it.
      tabIndex={0}
      className={cn("overflow-hidden outline-ring motion-reduce:overflow-auto", className)}
      style={{ maskImage: fade > 0 ? mask : undefined, ...style }}
      {...props}
    >
      <div ref={track} className={cn("flex", vertical ? "flex-col items-center" : "w-max")} style={{ gap }}>
        {Array.from({ length: copies }, (_, i) => (
          <div
            key={i}
            aria-hidden={i > 0 || undefined}
            inert={i > 0}
            className={cn("flex shrink-0", vertical && "flex-col", i > 0 && "motion-reduce:hidden")}
            style={{ gap }}
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
