"use client";

import * as React from "react";
import { ArrowRotateClockwiseIcon, CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface FollowThroughProps extends Omit<React.ComponentProps<"button">, "onClick"> {
  /** The work. The button waits for the promise, and a rejection counts as a failure. */
  onPress: () => Promise<unknown>;
  /** Label while it works. */
  busy?: string;
  /** Label when it worked. */
  done?: string;
  /** Label when it did not. Pressing it tries again. */
  failed?: string;
  /** Seconds the result stays before the button is ready again. 0 keeps it. */
  rest?: number;
  /** Shortest time to show the work, in milliseconds, so a fast answer does not flash. */
  least?: number;
}

type Phase = "idle" | "busy" | "done" | "failed";
const PLACE: Record<Phase, number> = { idle: 0, busy: 1, done: 2, failed: 2 };

/** A button that sees it through: it works, tells you how it went, and offers another go. It never loses focus. */
export function FollowThrough({ ref, onPress, children, busy = "Sending", done = "Sent", failed = "Try again", rest = 2.5, least = 600, className, type = "button", ...props }: FollowThroughProps) {
  const root = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [phase, setPhase] = React.useState<Phase>("idle");
  const width = React.useRef(0);

  React.useEffect(() => {
    if (phase !== "done" || !rest) return;
    const clock = setTimeout(() => setPhase("idle"), rest * 1000);
    return () => clearTimeout(clock);
  }, [phase, rest]);

  // The button grows and shrinks to fit its words.
  React.useLayoutEffect(() => {
    const node = root.current!;
    const next = node.offsetWidth;
    const from = width.current;
    width.current = next;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (from && from !== next) node.animate([{ width: `${from}px` }, { width: `${next}px` }], { duration: 320, easing: "cubic-bezier(0.3, 1.3, 0.4, 1)" });
    if (phase === "failed") node.animate([0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: "ease-out" });
  }, [phase]);

  const press = async () => {
    if (phase === "busy" || phase === "done") return;
    setPhase("busy");
    const wait = new Promise((ready) => setTimeout(ready, least));
    const worked = await Promise.resolve()
      .then(onPress)
      .then(
        () => true,
        () => false,
      );
    // Bad news does not wait.
    if (worked) await wait;
    setPhase(worked ? "done" : "failed");
  };

  const labels: { phase: Phase; text: React.ReactNode; icon?: React.ReactNode }[] = [
    { phase: "idle", text: children },
    { phase: "busy", text: busy },
    { phase: "done", text: done, icon: <CheckIcon size={18} /> },
    { phase: "failed", text: failed, icon: <ArrowRotateClockwiseIcon size={18} /> },
  ];

  return (
    <button
      ref={root}
      type={type}
      onClick={press}
      aria-disabled={phase === "busy" || undefined}
      data-phase={phase}
      className={cn(
        "relative inline-flex h-12 items-center justify-center overflow-clip rounded-full bg-primary px-6 font-medium whitespace-nowrap text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 data-[phase=busy]:cursor-progress data-[phase=failed]:bg-[color-mix(in_oklab,var(--destructive)_80%,black)] data-[phase=failed]:text-white",
        className,
      )}
      {...props}
    >
      {/* Moves quickly at first and slows down, because nobody knows how long it takes. The end is always the real end. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 origin-left bg-primary-foreground/20 motion-reduce:transition-none",
          phase === "idle" && "scale-x-0 opacity-0",
          phase === "busy" && "scale-x-92 transition-[scale] duration-9000 ease-[cubic-bezier(0.05,0.7,0.1,1)]",
          phase === "done" && "scale-x-100 opacity-0 transition-[scale,opacity] duration-[250ms,500ms] ease-out",
          phase === "failed" && "scale-x-0 opacity-0 transition-[scale] duration-300",
        )}
      />
      {labels.map((label) => {
        const on = label.phase === phase;
        const off = PLACE[label.phase] - PLACE[phase];
        return (
          <span
            key={label.phase}
            aria-hidden={!on}
            className={cn("flex items-center gap-2 transition-[translate,opacity,visibility] duration-250 ease-out motion-reduce:transition-none", on ? "relative" : "invisible absolute opacity-0", !on && (off < 0 ? "-translate-y-6" : "translate-y-6"))}
          >
            {label.icon && <span className={cn("transition-[scale] delay-100 duration-300 ease-[cubic-bezier(0.3,1.8,0.5,1)] motion-reduce:transition-none", !on && "scale-0")}>{label.icon}</span>}
            {label.text}
          </span>
        );
      })}
      <span role="status" className="sr-only">
        {phase === "idle" ? "" : phase === "failed" ? "That did not work" : labels.find((label) => label.phase === phase)?.text}
      </span>
    </button>
  );
}
