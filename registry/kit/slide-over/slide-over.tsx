"use client";

import * as React from "react";
import { ArrowRightIcon, CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SlideOverProps extends React.ComponentProps<"div"> {
  /** Say what will happen at the end of the track. */
  label?: string;
  doneLabel?: string;
  /** Shown when `onConfirm` fails. */
  failLabel?: string;
  /** Runs at the end of the track. Return a promise and the button waits for it. */
  onConfirm?: () => unknown;
  /** How far the handle must go before letting go counts, from 0 to 1. */
  threshold?: number;
  /** Milliseconds before a finished button goes back to the start. 0 keeps it finished. */
  resetAfter?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
}

type Phase = "rest" | "armed" | "busy" | "done" | "failed";

/** A button you slide, for things that should not happen by a stray tap in a pocket. */
export function SlideOver({ label = "Slide to pay", doneLabel = "Paid", failLabel = "That did not work. Slide again.", onConfirm, threshold = 0.85, resetAfter = 0, icon, disabled = false, className, ...props }: SlideOverProps) {
  const track = React.useRef<HTMLDivElement>(null);
  const handle = React.useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = React.useState<Phase>("rest");
  const [held, setHeld] = React.useState(false);
  const pull = React.useRef<{ x: number; from: number; far: boolean } | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const locked = disabled || phase === "busy" || phase === "done";

  // One number moves everything: the handle, the filled part and the words that fade under it.
  const put = (at: number) => track.current!.style.setProperty("--at", String(at));
  const room = () => track.current!.clientWidth - handle.current!.offsetWidth - 8;

  const run = async () => {
    clearTimeout(timer.current);
    put(1);
    setPhase("busy");
    try {
      await onConfirm?.();
      setPhase("done");
      if (resetAfter > 0)
        timer.current = setTimeout(() => {
          put(0);
          setPhase("rest");
        }, resetAfter);
    } catch {
      put(0);
      setPhase("failed");
    }
  };
  const drop = () => {
    const was = pull.current;
    pull.current = null;
    setHeld(false);
    if (!was) return;
    const at = Number(track.current!.style.getPropertyValue("--at"));
    if (at >= threshold) run();
    else put(0);
  };

  const words = { rest: label, armed: "Press again to confirm", busy: label, done: doneLabel, failed: failLabel }[phase];
  const glide = held ? "" : "transition-[translate,width,opacity] duration-450 ease-[cubic-bezier(0.25,1.35,0.4,1)] motion-reduce:transition-none";

  return (
    <div className={cn("w-full max-w-sm", disabled && "opacity-50", className)} {...props}>
      <div ref={track} className="@container relative h-16 overflow-hidden rounded-full bg-muted p-1 select-none" style={{ "--at": 0 } as React.CSSProperties}>
        {/* What the handle has passed. */}
        <span aria-hidden className={cn("absolute inset-y-0 left-0 rounded-full bg-primary", glide)} style={{ width: "calc(4rem + (100cqw - 4rem) * var(--at))" }} />
        <span aria-hidden className={cn("pointer-events-none absolute inset-0 grid place-items-center pr-6 pl-18 text-center leading-5 font-medium text-foreground/80", glide)} style={{ opacity: "calc(1 - var(--at) * 1.6)" }}>
          {words}
        </span>
        <span aria-hidden className={cn("pointer-events-none absolute inset-0 grid place-items-center px-18 font-medium text-primary-foreground transition-[opacity,translate] duration-300 motion-reduce:transition-none", phase === "done" ? "opacity-100" : "translate-y-1 opacity-0")}>
          {doneLabel}
        </span>
        <button
          ref={handle}
          type="button"
          aria-label={words}
          aria-disabled={locked}
          onPointerDown={(event) => {
            if (locked || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pull.current = { x: event.clientX, from: Number(track.current!.style.getPropertyValue("--at")), far: false };
            setHeld(true);
            if (phase === "failed") setPhase("rest");
          }}
          onPointerMove={(event) => {
            const was = pull.current;
            if (!was) return;
            const by = event.clientX - was.x;
            if (Math.abs(by) > 4) was.far = true;
            put(Math.max(0, Math.min(1, was.from + by / room())));
          }}
          onPointerUp={(event) => {
            // A tap goes nowhere, so the handle hops to show which way it wants to go.
            if (pull.current && !pull.current.far && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
              event.currentTarget.animate([{ transform: "none" }, { transform: "translateX(28px)", easing: "ease-in" }, { transform: "none" }, { transform: "translateX(7px)" }, { transform: "none" }], { duration: 620, easing: "ease-out" });
            drop();
          }}
          onPointerCancel={drop}
          onClick={(event) => {
            // Keyboards, screen readers and voice control cannot slide: ask twice instead.
            if (event.detail !== 0 || locked) return;
            if (phase === "armed") return void run();
            setPhase("armed");
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setPhase((now) => (now === "armed" ? "rest" : now)), 5000);
          }}
          className={cn("relative grid size-14 cursor-grab touch-pan-y place-items-center rounded-full bg-background text-foreground shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring active:cursor-grabbing aria-disabled:cursor-default", glide)}
          style={{ translate: "calc((100cqw - 4rem) * var(--at)) 0" }}
        >
          {(["rest", "busy", "done"] as const).map((key) => (
            <span key={key} aria-hidden className={cn("col-start-1 row-start-1 grid place-items-center transition-[opacity,scale] duration-250 motion-reduce:transition-none [&_svg]:size-5.5", (phase === "busy" || phase === "done" ? phase : "rest") === key ? "" : "scale-50 opacity-0")}>
              {key === "rest" ? (icon ?? <ArrowRightIcon />) : key === "done" ? <CheckIcon /> : <span className={cn("size-5.5 rounded-full border-2 border-current/20 border-t-current", phase === "busy" && "animate-spin motion-reduce:animate-none")} />}
            </span>
          ))}
        </button>
      </div>
      <p role="status" className="sr-only">
        {phase === "busy" ? "Working" : phase === "rest" ? "" : words}
      </p>
    </div>
  );
}
