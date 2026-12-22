"use client";

import * as React from "react";
import { CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface HoldToConfirmProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  /** Label at rest. Say what will happen. */
  label?: string;
  /** Label while the button is held. */
  holdingLabel?: string;
  /** Label once confirmed. */
  doneLabel?: string;
  /** How long to hold, in milliseconds. */
  duration?: number;
  /** Color of the action. */
  tone?: "destructive" | "primary";
  /** Milliseconds before the button returns to rest. 0 keeps it confirmed. */
  resetAfter?: number;
  /** Runs once the hold is complete. */
  onConfirm?: () => void;
  /** Icon before the label. Turns into a check once confirmed. */
  icon?: React.ReactNode;
}

const TONES = {
  destructive: { rest: "bg-destructive/10 text-[color-mix(in_oklab,var(--destructive)_82%,var(--foreground))]", fill: "bg-destructive text-white dark:text-black" },
  primary: { rest: "bg-secondary text-secondary-foreground", fill: "bg-primary text-primary-foreground" },
};

/** A button that must be held to run, for actions that are hard to undo. */
export function HoldToConfirm({
  label = "Hold to delete",
  holdingLabel = "Keep holding",
  doneLabel = "Deleted",
  duration = 1200,
  tone = "destructive",
  resetAfter = 2400,
  onConfirm,
  icon,
  className,
  disabled,
  ...props
}: HoldToConfirmProps) {
  const [phase, setPhase] = React.useState<"rest" | "holding" | "armed" | "done">("rest");
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const later = (next: () => void, wait: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(next, wait);
  };
  const confirm = () => {
    setPhase("done");
    onConfirm?.();
    if (resetAfter > 0) later(() => setPhase("rest"), resetAfter);
  };
  const start = () => {
    if (disabled || phase === "holding" || phase === "done") return;
    setPhase("holding");
    later(confirm, duration);
  };
  const stop = () => {
    if (phase !== "holding") return;
    clearTimeout(timer.current);
    setPhase("rest");
  };

  const filled = phase === "holding" || phase === "done";
  const text = { rest: label, holding: holdingLabel, armed: "Press again to confirm", done: doneLabel };
  const face = (
    <span className="col-start-1 row-start-1 flex items-center justify-center gap-2 px-6">
      {icon && <span className="grid size-5 place-items-center [&_svg]:size-5">{phase === "done" ? <CheckIcon /> : icon}</span>}
      <span className="grid">
        {/* Every label shares one cell, so the width never jumps. */}
        {(["rest", "holding", "armed", "done"] as const).map((key) => (
          <span
            key={key}
            className={cn(
              "col-start-1 row-start-1 flex items-center justify-center gap-2 transition-[opacity,translate,visibility] duration-200 motion-reduce:transition-none",
              phase === key ? "opacity-100" : "invisible translate-y-1 opacity-0",
              key === "armed" && phase !== "armed" && "hidden",
            )}
          >
            {key === "done" && !icon && <CheckIcon className="size-5" />}
            {text[key]}
          </span>
        ))}
      </span>
    </span>
  );

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={text[phase]}
      data-phase={phase}
      className={cn(
        "relative inline-grid h-12 touch-manipulation place-items-center overflow-hidden rounded-full text-base font-medium select-none [-webkit-touch-callout:none]",
        "transition-[scale] duration-300 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
        phase === "holding" && "scale-[0.97] motion-reduce:scale-100",
        TONES[tone].rest,
        className,
      )}
      onPointerDown={(event) => event.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== " " && event.key !== "Enter") return;
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event) => (event.key === " " || event.key === "Enter") && stop()}
      onClick={(event) => {
        // Screen readers and voice control send a click with no pointer: ask twice instead of a hold.
        if (event.detail !== 0 || disabled || phase === "done") return;
        if (phase === "armed") return confirm();
        setPhase("armed");
        later(() => setPhase("rest"), 4000);
      }}
      {...props}
    >
      <span aria-hidden className="col-start-1 row-start-1">
        {face}
      </span>
      <span
        aria-hidden
        className={cn("absolute inset-0 grid place-items-center", TONES[tone].fill, !filled && "invisible")}
        style={{
          clipPath: filled ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
          transition: `clip-path ${phase === "holding" ? `${duration}ms linear` : "350ms cubic-bezier(0.2, 0.8, 0.2, 1)"}, visibility ${filled ? 0 : 350}ms`,
        }}
      >
        {face}
      </span>
      <span role="status" className="sr-only">
        {phase === "done" ? doneLabel : phase === "armed" ? text.armed : ""}
      </span>
    </button>
  );
}
