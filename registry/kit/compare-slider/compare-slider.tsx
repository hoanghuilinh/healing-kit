"use client";

import * as React from "react";
import { ArrowsLeftRightTrailIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface CompareSliderProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** What sits on the left of the divider. */
  before: React.ReactNode;
  /** What sits on the right of the divider. */
  after: React.ReactNode;
  beforeLabel?: string;
  afterLabel?: string;
  /** Where the divider rests, in percent. */
  start?: number;
  /** Lean of the divider, in degrees. */
  angle?: number;
  /** Move with the pointer, with no need to press. */
  follow?: boolean;
}

/** Two versions of one thing, with a divider you can drag, lean, or move with the arrow keys. */
export function CompareSlider({
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
  start = 50,
  angle = 8,
  follow = false,
  className,
  style,
  "aria-label": label = "Comparison divider",
  ref,
  ...props
}: CompareSliderProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  // Starts nearly closed and opens when it comes into view, which shows that the divider moves.
  const [at, setAt] = React.useState(92);
  const [held, setHeld] = React.useState(false);

  React.useEffect(() => {
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setAt(start);
        seen.disconnect();
      },
      { threshold: 0.35 },
    );
    seen.observe(root.current!);
    return () => seen.disconnect();
  }, [start]);

  const move = (event: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    const lean = Math.tan((angle * Math.PI) / 180) * (box.height / 2 - (event.clientY - box.top));
    setAt(Math.min(100, Math.max(0, ((event.clientX - box.left - lean) / box.width) * 100)));
  };
  const lean = `tan(${angle}deg) * 50cqh`;
  const glide = !held && "transition-[clip-path,translate,opacity] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none";
  const tag = "pointer-events-none absolute bottom-4 rounded-full bg-black/60 px-3 py-1 text-sm font-medium text-white transition-opacity duration-200";

  return (
    <div
      ref={root}
      className={cn("group/compare relative touch-pan-y overflow-hidden select-none [container-type:size]", follow ? "cursor-ew-resize" : "cursor-grab active:cursor-grabbing", className)}
      style={style}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
        // The first press glides over, then the divider sticks to the pointer.
        requestAnimationFrame(() => setTimeout(() => setHeld(true), 120));
      }}
      onPointerMove={(event) => {
        if (!event.buttons && !(follow && event.pointerType === "mouse")) return;
        if (!held) setHeld(true);
        move(event);
      }}
      onPointerUp={() => setTimeout(() => setHeld(false), 130)}
      onPointerCancel={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onDragStart={(event) => event.preventDefault()}
      {...props}
    >
      <div className="absolute inset-0 *:size-full">{after}</div>
      <div
        className={cn("absolute inset-0 *:size-full", glide)}
        style={{ clipPath: `polygon(-50% 0, calc(${at}% + ${lean}) 0, calc(${at}% - ${lean}) 100%, -50% 100%)` }}
      >
        {before}
      </div>
      <span className={cn(tag, "left-4", at < 24 && "opacity-0")}>{beforeLabel}</span>
      <span className={cn(tag, "right-4", at > 76 && "opacity-0")}>{afterLabel}</span>
      <div aria-hidden className={cn("pointer-events-none absolute inset-y-0 left-0 w-0", glide)} style={{ translate: `${at}cqw` }}>
        <span className="absolute -inset-y-1/4 -left-px w-0.5 bg-white shadow-[0_0_12px_rgb(0_0_0/0.35)]" style={{ rotate: `${angle}deg` }} />
        <span
          className={cn(
            "absolute top-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-white text-black shadow-lg transition-[scale] duration-200 motion-reduce:transition-none",
            "group-has-[input:focus-visible]/compare:ring-4 group-has-[input:focus-visible]/compare:ring-black/70",
            held && "scale-85",
          )}
        >
          <ArrowsLeftRightTrailIcon size={20} />
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(at)}
        aria-label={label}
        aria-valuetext={`${Math.round(at)}% ${beforeLabel}, ${100 - Math.round(at)}% ${afterLabel}`}
        onChange={(event) => setAt(Number(event.target.value))}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
    </div>
  );
}
