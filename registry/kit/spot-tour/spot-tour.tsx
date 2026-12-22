"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Popover } from "@base-ui/react/popover";

import { cn } from "@/lib/utils";

export interface SpotStep {
  /** CSS selector of the thing to point at. Leave out for a card in the middle of the screen. */
  target?: string;
  title: string;
  body?: React.ReactNode;
  /** The person goes on by pressing the thing itself, not a button on the card. */
  tryIt?: boolean;
}

export interface SpotTourProps {
  steps: SpotStep[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Runs when someone reaches the end, not when they leave early. */
  onFinish?: () => void;
  /** Space around the thing in the light, in pixels. */
  padding?: number;
  /** How dark the rest gets, from 0 to 1. */
  dim?: number;
  /** Milliseconds for the light to travel. */
  duration?: number;
  className?: string;
}

const PAD = 12;

/** A tour that walks a light from one thing to the next. What is in the light still works, so people can try it. */
export function SpotTour({ steps, open: controlled, defaultOpen = false, onOpenChange, onFinish, padding = 8, dim = 0.6, duration = 480, className }: SpotTourProps) {
  const [inner, setInner] = React.useState(defaultOpen);
  const open = controlled ?? inner;
  const [at, setAt] = React.useState(0);
  const [moving, setMoving] = React.useState(false);
  const [place, setPlace] = React.useState<{ anchor: Element | { getBoundingClientRect: () => DOMRect }; side: "top" | "bottom" } | null>(null);
  const shade = React.useRef<HTMLDivElement>(null);
  const rim = React.useRef<HTMLDivElement>(null);
  const card = React.useRef<HTMLDivElement>(null);
  const forward = React.useRef<HTMLButtonElement>(null);
  const spot = React.useRef<{ x: number; y: number; w: number; h: number; r: number } | null>(null);
  const ready = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const step = steps[Math.min(at, steps.length - 1)];
  const last = at === steps.length - 1;
  const target = step?.target;

  const close = () => {
    setInner(false);
    onOpenChange?.(false);
  };
  const next = () => {
    if (last) {
      onFinish?.();
      close();
    } else setAt(at + 1);
  };
  const press = React.useEffectEvent(() => next());

  React.useEffect(() => {
    if (open) return;
    // The next tour starts from the beginning, once this one is out of sight.
    const timer = setTimeout(() => {
      setAt(0);
      spot.current = null;
    }, 200);
    return () => clearTimeout(timer);
  }, [open]);

  // Keeps the light on its target through scrolling, resizing and layout changes.
  React.useEffect(() => {
    if (!open) return;
    const node = target ? document.querySelector<HTMLElement>(target) : null;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = node?.getBoundingClientRect();
    if (box && (box.top < 80 || box.bottom > window.innerHeight - 160)) node!.scrollIntoView({ block: "center", behavior: "instant" });

    const goal = () => {
      if (!node?.isConnected) return { x: window.innerWidth / 2, y: window.innerHeight / 2, w: 0, h: 0, r: 0 };
      const { left, top, width, height } = node.getBoundingClientRect();
      const corner = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
      return { x: left - padding, y: top - padding, w: width + padding * 2, h: height + padding * 2, r: Math.min(corner + padding, height / 2 + padding, width / 2 + padding) };
    };
    const from = spot.current;
    const first = goal();
    // What is left of the trip fades out, so scrolling halfway never makes the light lag behind.
    const gap = from && !still ? { x: from.x - first.x, y: from.y - first.y, w: from.w - first.w, h: from.h - first.h, r: from.r - first.r } : null;
    const start = performance.now();
    let frame = 0;
    let drawn = "";
    const tick = (now: number) => {
      const spent = Math.min(1, (now - start) / Math.max(1, duration));
      const left = gap ? (1 - spent) ** 3 * (1 + 2 * spent) : 0;
      const to = goal();
      const { x, y, w, h, r } = (spot.current = gap
        ? { x: to.x + gap.x * left, y: to.y + gap.y * left, w: Math.max(0, to.w + gap.w * left), h: Math.max(0, to.h + gap.h * left), r: Math.max(0, to.r + gap.r * left) }
        : to);
      const [W, H] = [window.innerWidth, window.innerHeight];
      const hole = `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
      const path = `path(evenodd, "M0 0H${W}V${H}H0Z${hole}")`;
      if (path !== drawn && shade.current && rim.current) {
        drawn = path;
        // The dark sheet has a real hole in it: presses inside go through to the page.
        shade.current.style.clipPath = path;
        rim.current.style.cssText = `transform:translate(${x}px,${y}px);width:${w}px;height:${h}px;border-radius:${r}px;opacity:${w ? 1 : 0}`;
      }
      frame = requestAnimationFrame(tick);
    };
    tick(start);
    return () => cancelAnimationFrame(frame);
  }, [open, target, padding, duration]);

  React.useEffect(() => {
    if (!open || !step?.tryIt || !target) return;
    const node = document.querySelector(target);
    const go = () => press();
    node?.addEventListener("click", go);
    return () => node?.removeEventListener("click", go);
  }, [open, step?.tryIt, target]);

  // Targets are looked up after the page has drawn, so a tour can open together with what it points at.
  React.useEffect(() => {
    if (!open) return;
    const middle = { getBoundingClientRect: () => new DOMRect(window.innerWidth / 2, window.innerHeight / 2 - 90, 0, 0) };
    const frame = requestAnimationFrame(() => {
      const anchor = (target && document.querySelector(target)) || middle;
      const { top, bottom } = anchor.getBoundingClientRect();
      const need = (card.current?.offsetHeight ?? 230) + padding + PAD + 16;
      // Below if it fits, else above. When neither fits the card lies over a corner of its target.
      setPlace({ anchor, side: window.innerHeight - bottom < need && top >= need ? "top" : "bottom" });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, target, padding]);

  // The card glides only between steps. While the page scrolls it stays glued to its target.
  React.useEffect(() => {
    if (!open || at === 0) return;
    const on = requestAnimationFrame(() => setMoving(true));
    const off = setTimeout(() => setMoving(false), duration + 60);
    (forward.current ?? card.current)?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(on);
      clearTimeout(off);
    };
  }, [open, at, duration]);

  if (!ready || !step) return null;
  const quiet = "h-11 rounded-full px-4 font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50";
  return (
    <>
      {open &&
        createPortal(
          <>
            <div ref={shade} aria-hidden className="fixed inset-0 z-50 bg-black transition-opacity duration-200 motion-reduce:transition-none starting:opacity-0!" style={{ opacity: dim }} />
            <div ref={rim} aria-hidden className="pointer-events-none fixed top-0 left-0 z-50 shadow-[0_0_0_1.5px_rgb(255_255_255/0.9)]" />
          </>,
          document.body,
        )}
      <Popover.Root
        open={open && place !== null}
        onOpenChange={(now, details) => {
          // Pressing the page is part of the tour. Only Escape and the buttons end it.
          if (!now && details.reason === "escape-key") close();
        }}
      >
        <Popover.Portal>
          <Popover.Positioner
            anchor={place?.anchor}
            side={place?.side}
            collisionAvoidance={{ side: "shift", align: "shift", fallbackAxisSide: "none" }}
            sideOffset={padding + PAD}
            collisionPadding={16}
            positionMethod="fixed"
            className={cn("z-50 motion-reduce:transition-none", moving && "transition-[top,left,right,bottom,transform] duration-(--travel) ease-[cubic-bezier(0.3,0.9,0.2,1)]")}
            style={{ "--travel": `${duration}ms` } as React.CSSProperties}
          >
            <Popover.Popup
              ref={card}
              initialFocus={() => forward.current ?? card.current}
              className={cn(
                "w-80 max-w-[calc(100vw-2rem)] origin-(--transform-origin) rounded-2xl border bg-popover p-5 text-popover-foreground shadow-2xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none",
                className,
              )}
            >
              <div aria-live="polite">
                <div key={at} className="transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0">
                  <p className="mb-1.5 text-sm text-muted-foreground tabular-nums">
                    {at + 1} of {steps.length}
                  </p>
                  <Popover.Title className="text-lg leading-snug font-semibold text-balance">{step.title}</Popover.Title>
                  {step.body && <Popover.Description render={<div />} className="mt-1.5 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{step.body}</Popover.Description>}
                </div>
              </div>
              <div className="mt-4 -mr-1 -mb-1 flex items-center justify-end gap-1 text-sm">
                {!last && (
                  <button type="button" onClick={close} className={cn(quiet, "mr-auto -ml-4 text-muted-foreground")}>
                    Leave the tour
                  </button>
                )}
                {at > 0 && (
                  <button type="button" onClick={() => setAt(at - 1)} className={quiet}>
                    Back
                  </button>
                )}
                {!step.tryIt && (
                  <button ref={forward} type="button" onClick={next} className="h-11 rounded-full bg-primary px-5 font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50">
                    {last ? "Done" : "Next"}
                  </button>
                )}
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}
