"use client";

import * as React from "react";
import { ChevronDownIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface UnfoldCardProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The face that always shows. */
  cover: React.ReactNode;
  /** The folded parts, from top to bottom. */
  panels: React.ReactNode[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  openLabel?: string;
  closeLabel?: string;
  /** Milliseconds to unfold when you press. */
  duration?: number;
  /** Depth of the creases, from 0 to 1. */
  shade?: number;
}

/** A card folded like a map. Press the edge, or pull it down and feel it open. */
export function UnfoldCard({ ref, cover, panels, open: controlled, defaultOpen = false, onOpenChange, openLabel = "Unfold", closeLabel = "Fold", duration = 700, shade = 0.5, className, style, ...props }: UnfoldCardProps) {
  const id = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [inner, setInner] = React.useState(defaultOpen);
  const open = controlled ?? inner;
  // How far it is unfolded, from 0 to 1. Lives in a CSS variable, so the paper moves without renders.
  const amount = React.useRef(open ? 1 : 0);
  const frame = React.useRef(0);
  const [busy, setBusy] = React.useState(false);
  const grab = React.useRef<{ y: number; from: number; full: number; moved: boolean; last: number; speed: number } | null>(null);

  const put = (next: number) => {
    amount.current = Math.min(1, Math.max(0, next));
    root.current?.style.setProperty("--open", String(amount.current));
  };
  const glide = React.useEffectEvent((goal: number) => {
    cancelAnimationFrame(frame.current);
    const from = amount.current;
    if (from === goal || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      put(goal);
      return setBusy(false);
    }
    const start = performance.now();
    const time = Math.max(180, duration * Math.abs(goal - from));
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / time);
      put(from + (goal - from) * (1 - (1 - t) ** 3));
      if (t < 1) frame.current = requestAnimationFrame(step);
      else setBusy(false);
    };
    frame.current = requestAnimationFrame(step);
  });

  // Each panel knows its own height, so the paper never stretches.
  React.useEffect(() => {
    const sheets = root.current!.querySelectorAll<HTMLElement>("[data-sheet]");
    const measure = new ResizeObserver((entries) => entries.forEach(({ target }) => (target.parentElement as HTMLElement).style.setProperty("--tall", String((target as HTMLElement).offsetHeight))));
    sheets.forEach((sheet) => measure.observe(sheet));
    return () => measure.disconnect();
  }, [panels.length]);

  React.useEffect(() => {
    glide(open ? 1 : 0);
    return () => cancelAnimationFrame(frame.current);
  }, [open]);

  const set = (next: boolean) => {
    setBusy(true);
    if (next === open) return glide(next ? 1 : 0);
    setInner(next);
    onOpenChange?.(next);
  };

  const drop = () => {
    const was = grab.current;
    grab.current = null;
    if (!was?.moved) return;
    // Half of the paper out is enough. Half of the angle would ask for much more.
    set(Math.abs(was.speed) > 0.35 ? was.speed > 0 : Math.sin((amount.current * Math.PI) / 2) > 0.5);
  };

  return (
    <div ref={root} className={cn("w-full max-w-sm", className)} style={{ "--open": open ? 1 : 0, "--turn": "calc(90deg * (1 - var(--open)))", ...style } as React.CSSProperties} {...props}>
      <div className="relative z-10 overflow-hidden rounded-t-2xl border border-b-0 bg-card text-card-foreground">{cover}</div>
      <div id={`${id}panels`} inert={!open && !busy} className="relative">
        {panels.map((panel, i) => {
          const away = i % 2 === 0;
          return (
            // The strip is exactly as tall as the tilted sheet looks from 1400px away, so the creases always meet.
            <div key={i} className="relative perspective-[1400px]" style={{ height: "calc(1px * 2800 * var(--tall, 0) * cos(var(--turn)) / (2800 + var(--tall, 0) * sin(var(--turn))))" }}>
              <div
                data-sheet
                className={cn("absolute inset-x-0 border-x bg-card text-card-foreground", away ? "top-0 origin-top" : "bottom-0 origin-bottom")}
                style={{ transform: `rotateX(calc(var(--turn) * ${away ? -1 : 1}))` }}
              >
                {panel}
                <span
                  aria-hidden
                  className={cn("pointer-events-none absolute inset-0", away ? "bg-linear-to-b from-black/15 to-black/70" : "bg-linear-to-t from-black/0 to-black/40")}
                  style={{ opacity: `calc(sin(var(--turn)) * ${shade})` }}
                />
                {/* The crease stays faintly visible when the paper lies flat. */}
                <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 h-6", away ? "top-0 bg-linear-to-b" : "bottom-0 bg-linear-to-t", "from-foreground/5 to-transparent")} style={{ opacity: shade * 1.6 }} />
              </div>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}panels`}
        // The keyboard sends no pointer, so its press always counts.
        onClick={(event) => (event.detail === 0 || !grab.current?.moved) && set(!open)}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          cancelAnimationFrame(frame.current);
          event.currentTarget.setPointerCapture(event.pointerId);
          const full = [...root.current!.querySelectorAll<HTMLElement>("[data-sheet]")].reduce((sum, sheet) => sum + sheet.offsetHeight, 0);
          grab.current = { y: event.clientY, from: Math.sin((amount.current * Math.PI) / 2), full, moved: false, last: event.timeStamp, speed: 0 };
        }}
        onPointerMove={(event) => {
          const was = grab.current;
          if (!was) return;
          const by = event.clientY - was.y;
          if (!was.moved && Math.abs(by) < 5) return;
          if (!was.moved) setBusy(true);
          was.moved = true;
          // Turn the distance back into an angle, so the edge stays under the finger.
          const before = amount.current;
          put((Math.asin(Math.min(1, Math.max(0, was.from + by / was.full))) * 2) / Math.PI);
          was.speed = ((amount.current - before) / Math.max(1, event.timeStamp - was.last)) * 100;
          was.last = event.timeStamp;
        }}
        onPointerUp={() => {
          const was = grab.current;
          if (!was?.moved) return void (grab.current = null);
          drop();
          // The click that follows a pull is not a press.
          grab.current = { ...was };
          setTimeout(() => (grab.current = null));
        }}
        onPointerCancel={drop}
        className="relative z-10 flex h-12 w-full cursor-grab touch-none items-center justify-center gap-1.5 rounded-b-2xl border border-t-0 bg-card text-sm font-medium text-card-foreground shadow-lg shadow-black/8 outline-none select-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
      >
        {open ? closeLabel : openLabel}
        <ChevronDownIcon size={16} className="transition-[rotate] duration-300 motion-reduce:transition-none" style={{ rotate: open ? "180deg" : "0deg" }} />
      </button>
    </div>
  );
}
