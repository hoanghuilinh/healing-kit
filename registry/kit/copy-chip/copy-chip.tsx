"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface CopyChipProps extends Omit<React.ComponentProps<"button">, "children" | "value" | "onCopy"> {
  /** What gets copied. Long values lose their middle, never their ending. */
  value: string;
  /** Text shown once it is copied. */
  done?: string;
  /** Letters kept at the end when the value is too long. */
  tail?: number;
  /** Milliseconds before it goes back. */
  hold?: number;
  onCopy?: (value: string) => void;
}

/** A value you can copy with one press. Ink spreads from your finger, so you know it worked. */
export function CopyChip({ value, done = "Copied", tail = 6, hold = 1600, onCopy, onClick, className, ...props }: CopyChipProps) {
  const [state, setState] = React.useState<"idle" | "done" | "failed">("idle");
  const [spot, setSpot] = React.useState("50% 50%");
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    const box = event.currentTarget.getBoundingClientRect();
    // A key press has no position, so the ink starts at the icon.
    setSpot(event.detail ? `${event.clientX - box.left}px ${event.clientY - box.top}px` : `calc(100% - 1.5rem) 50%`);
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("done");
      onCopy?.(value);
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), hold);
  };

  const cut = Math.max(0, value.length - tail);
  const on = state !== "idle";
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${value}`}
      className={cn("group relative inline-flex h-12 max-w-full min-w-36 items-center overflow-hidden rounded-full border bg-card pr-4 pl-5 text-left font-mono text-sm text-card-foreground transition-[scale] duration-150 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-98 motion-reduce:transition-none", className)}
      {...props}
    >
      <span aria-hidden className="flex min-w-0 flex-1">
        <span className="truncate">{value.slice(0, cut)}</span>
        <span className="shrink-0 whitespace-pre">{value.slice(cut)}</span>
      </span>
      <CopyIcon size={17} className="ml-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
      <span
        aria-hidden
        className={cn(
          "absolute -inset-px flex items-center justify-center gap-2 bg-primary font-sans font-medium text-primary-foreground transition-[clip-path,opacity] ease-out motion-reduce:transition-none",
          on ? "duration-450" : "opacity-0 duration-250",
        )}
        // Leaving fades in place, so the ink never seems to run backwards.
        style={{ clipPath: `circle(${on ? "150%" : "0%"} at ${spot})`, transitionProperty: on ? "clip-path" : "opacity", transitionDelay: "0ms" }}
      >
        {state === "failed" ? (
          "Press and hold to copy"
        ) : (
          <>
            <CheckIcon size={17} /> {done}
          </>
        )}
      </span>
      <span role="status" className="sr-only">
        {state === "done" ? done : state === "failed" ? "Copying is blocked here. Select the text to copy it." : ""}
      </span>
    </button>
  );
}
