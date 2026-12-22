"use client";

import * as React from "react";
import { CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface StepProgressProps extends Omit<React.ComponentProps<"nav">, "children" | "onSelect"> {
  /** Short names, in order. */
  steps: string[];
  /** The step in progress, from 0. Pass the number of steps when all are done. */
  current: number;
  /** Lets people go back to a finished step. */
  onSelect?: (index: number) => void;
  /** Milliseconds for the line to reach the next step. */
  duration?: number;
}

/** Where you are in a long form. In a narrow space it folds into a ring with the step's name. */
export function StepProgress({ steps, current, onSelect, duration = 500, className, "aria-label": label = "Progress", ...props }: StepProgressProps) {
  const total = steps.length;
  const done = current >= total;
  const time = { transitionDuration: `${duration}ms` };

  return (
    <nav aria-label={label} className={cn("@container w-full", className)} {...props}>
      <div className="flex items-center gap-4 @lg:hidden">
        <svg aria-hidden viewBox="0 0 48 48" className="size-12 shrink-0 -rotate-90" fill="none" strokeWidth={4}>
          <circle cx={24} cy={24} r={21} className="stroke-muted" />
          <circle cx={24} cy={24} r={21} pathLength={100} strokeLinecap="round" strokeDasharray={`${(Math.min(current + (done ? 0 : 0.5), total) / total) * 100} 200`} className="stroke-primary transition-[stroke-dasharray] ease-out motion-reduce:transition-none" style={time} />
        </svg>
        <p>
          <span className="block text-sm text-muted-foreground">{done ? `All ${total} steps done` : `Step ${current + 1} of ${total}`}</span>
          <span className="block font-medium">{done ? "Finished" : steps[current]}</span>
        </p>
      </div>

      <ol className="hidden @lg:flex">
        {steps.map((name, i) => {
          const state = i < current ? "done" : i === current ? "now" : "next";
          const Tag = state === "done" && onSelect ? "button" : "span";
          return (
            <li key={name} aria-current={state === "now" ? "step" : undefined} className={cn("relative flex-1", i === total - 1 && "flex-none")}>
              {i < total - 1 && (
                <span aria-hidden className="absolute top-[1.0625rem] right-2 left-11 h-0.5 overflow-hidden rounded-full bg-border">
                  <span className="block h-full origin-left bg-primary transition-transform ease-[cubic-bezier(0.5,0,0.2,1)] motion-reduce:transition-none" style={{ ...time, transform: `scaleX(${state === "done" ? 1 : 0})` }} />
                </span>
              )}
              <Tag
                {...(Tag === "button" ? { type: "button" as const, onClick: () => onSelect?.(i) } : {})}
                className={cn("group block rounded-lg pr-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50", state === "next" && "text-muted-foreground")}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-9 place-items-center rounded-full text-sm font-medium tabular-nums transition-[background-color,color,box-shadow] duration-300 motion-reduce:transition-none",
                    state === "done" && "bg-primary text-primary-foreground",
                    state === "now" && "bg-background text-foreground shadow-[inset_0_0_0_2px_var(--primary)]",
                    state === "next" && "bg-muted",
                  )}
                  // The circle fills when the line arrives, not before.
                  style={{ transitionDelay: state === "now" ? `${duration * 0.8}ms` : "0ms" }}
                >
                  {state === "done" ? <CheckIcon size={17} className="transition-[scale] duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:transition-none starting:scale-0" /> : i + 1}
                </span>
                <span className={cn("mt-2.5 block text-sm font-medium", Tag === "button" && "underline-offset-4 group-hover:underline")}>
                  {name}
                  {state === "done" && <span className="sr-only">, done</span>}
                </span>
              </Tag>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
