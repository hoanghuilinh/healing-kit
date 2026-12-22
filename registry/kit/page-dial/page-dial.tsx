"use client";

import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface PageDialProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
  /** How many pages there are. */
  pages: number;
  page?: number;
  defaultPage?: number;
  /** Runs when the dial comes to rest, not while it turns. */
  onPageChange?: (page: number) => void;
  /** Address of a page. With it the arrows are real links. */
  href?: (page: number) => string;
  /** Space between two pages on the dial, in pixels. */
  gap?: number;
  /** Every how many pages there is a number. */
  every?: number;
}

/** Page numbers on a dial. Step with the arrows, spin it to go far, or type where you want to be. */
export function PageDial({ pages, page: controlled, defaultPage = 1, onPageChange, href, gap = 14, every = 5, className, ...props }: PageDialProps) {
  const [inner, setInner] = React.useState(defaultPage);
  const page = Math.min(pages, Math.max(1, controlled ?? inner));
  // Where the dial is right now. It can stand between two pages.
  const [at, setAt] = React.useState<number | null>(null);
  const [typing, setTyping] = React.useState(false);
  const spin = React.useRef({ x: 0, from: 0, last: 0, time: 0, speed: 0, moved: false, down: false });
  const frame = React.useRef(0);
  const dial = React.useRef<HTMLDivElement>(null);
  const clamp = (value: number) => Math.min(pages, Math.max(1, value));
  const now = at ?? page;
  const near = Math.round(now);

  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const land = (next: number) => {
    setAt(null);
    setInner(next);
    if (next !== page) onPageChange?.(next);
  };
  /** Turns to a page and stops there. */
  const turn = (to: number, from = now) => {
    cancelAnimationFrame(frame.current);
    const goal = clamp(Math.round(to));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return land(goal);
    const far = Math.abs(goal - from);
    const time = Math.min(900, 180 + far * 40);
    let start = 0;
    const step = (clock: number) => {
      start ||= clock;
      const part = Math.min(1, (clock - start) / time);
      if (part === 1) return land(goal);
      setAt(from + (goal - from) * (1 - (1 - part) ** 3));
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  const down = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    cancelAnimationFrame(frame.current);
    event.currentTarget.setPointerCapture(event.pointerId);
    spin.current = { x: event.clientX, from: now, last: event.clientX, time: event.timeStamp, speed: 0, moved: false, down: true };
  };
  const move = (event: React.PointerEvent) => {
    const s = spin.current;
    if (!s.down) return;
    if (!s.moved && Math.abs(event.clientX - s.x) < 4) return;
    s.moved = true;
    const passed = Math.max(1, event.timeStamp - s.time);
    const keep = Math.exp(-passed / 30);
    s.speed = s.speed * keep + ((event.clientX - s.last) / passed) * (1 - keep);
    [s.last, s.time] = [event.clientX, event.timeStamp];
    setAt(clamp(s.from - (event.clientX - s.x) / gap));
  };
  const up = (event: React.PointerEvent) => {
    const s = spin.current;
    if (!s.down) return;
    s.down = false;
    if (!s.moved) {
      const box = dial.current!.getBoundingClientRect();
      return turn(now + (event.clientX - box.left - box.width / 2) / gap);
    }
    // Holding still before letting go means stop here.
    const speed = s.speed * Math.exp(-(event.timeStamp - s.time) / 30);
    turn(now - (speed * 260) / gap);
  };
  const key = (event: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
    const to = event.key === "Home" ? 1 : event.key === "End" ? pages : by ? near + by : null;
    if (to !== null) {
      cancelAnimationFrame(frame.current);
      land(clamp(to));
    } else if (/^[\d]$/.test(event.key) || event.key === "Enter") setTyping(true);
    else return;
    if (!/^\d$/.test(event.key)) event.preventDefault();
  };

  const arrow = (by: number, label: string, icon: React.ReactNode) => {
    const to = page + by;
    const off = to < 1 || to > pages;
    const look = "grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:pointer-events-none aria-disabled:opacity-35";
    if (href && !off)
      return (
        <a
          href={href(to)}
          rel={by > 0 ? "next" : "prev"}
          aria-label={label}
          className={look}
          onClick={(event) => {
            if (!onPageChange || event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            turn(to, page);
          }}
        >
          {icon}
        </a>
      );
    return (
      <button type="button" aria-label={label} aria-disabled={off || undefined} onClick={() => !off && turn(near + by)} className={look}>
        {icon}
      </button>
    );
  };

  const reach = 22;
  return (
    <nav aria-label="Pages" className={cn("flex w-full max-w-md items-center gap-1", className)} {...props}>
      {arrow(-1, "Previous page", <ArrowLeftIcon size={20} />)}
      <div className="relative h-16 min-w-0 flex-1">
        <div
          ref={dial}
          role="slider"
          tabIndex={0}
          aria-label="Page"
          aria-valuemin={1}
          aria-valuemax={pages}
          aria-valuenow={near}
          aria-valuetext={`Page ${near} of ${pages}`}
          onKeyDown={key}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            spin.current.down = false;
            turn(now);
          }}
          className="absolute inset-0 cursor-grab touch-pan-y overflow-hidden rounded-xl outline-none select-none [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)] active:cursor-grabbing"
        >
          {Array.from({ length: reach * 2 + 1 }, (_, i) => near - reach + i)
            .filter((n) => n >= 1 && n <= pages)
            .map((n) => {
              const off = n - now;
              const big = n % every === 0 || n === 1 || n === pages;
              // Numbers step aside for the one in the middle.
              const hidden = Math.abs(off) * gap < 38;
              return (
                <span key={n} aria-hidden className="absolute bottom-2 left-1/2 flex flex-col items-center" style={{ transform: `translateX(calc(-50% + ${(off * gap).toFixed(2)}px))` }}>
                  {big && <span className={cn("mb-1.5 text-xs text-muted-foreground tabular-nums transition-opacity duration-150", hidden && "opacity-0")}>{n}</span>}
                  <span className={cn("w-0.5 rounded-full", big ? "h-3.5 bg-foreground/60" : "h-2.5 bg-foreground/25")} />
                </span>
              );
            })}
          <span aria-hidden className="absolute bottom-1.5 left-1/2 h-5 w-0.75 -translate-x-1/2 rounded-full bg-primary" />
        </div>
        {typing ? (
          <input
            autoFocus
            inputMode="numeric"
            aria-label="Go to page"
            defaultValue=""
            placeholder={String(near)}
            onKeyDown={(event) => {
              if (event.key === "Escape") event.currentTarget.value = "";
              if (event.key === "Enter" || event.key === "Escape") {
                event.preventDefault();
                dial.current!.focus();
              }
            }}
            onBlur={(event) => {
              const to = parseInt(event.target.value, 10);
              setTyping(false);
              if (to) turn(to);
            }}
            className="absolute top-0 left-1/2 h-8 w-20 -translate-x-1/2 rounded-md bg-background text-center text-xl font-semibold tabular-nums ring-2 ring-ring outline-none placeholder:text-muted-foreground"
          />
        ) : (
          <button
            type="button"
            aria-label={`Page ${near} of ${pages}. Type a page`}
            onClick={() => setTyping(true)}
            className="absolute top-0 left-1/2 h-8 min-w-12 -translate-x-1/2 cursor-text rounded-md bg-background px-2 text-xl font-semibold tabular-nums outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {near}
          </button>
        )}
      </div>
      {arrow(1, "Next page", <ArrowRightIcon size={20} />)}
    </nav>
  );
}
