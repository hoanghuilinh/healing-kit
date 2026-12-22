"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ThinkingStep {
  title: string;
  /** What was found or decided. */
  detail?: React.ReactNode;
}

export interface ThinkingStepsProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Add to this list as the work goes on. The last one is the step in progress. */
  steps: ThinkingStep[];
  /** True once the answer starts. */
  done?: boolean;
  /** Line shown when the work is over. */
  summary?: string;
  defaultOpen?: boolean;
  /** Seconds for one pass of light over the current step. */
  shimmer?: number;
}

/** What an assistant is doing right now, in one line. Open it to read every step. */
export function ThinkingSteps({ steps, done = false, summary = "See how I got here", defaultOpen = false, shimmer = 2.2, className, ...props }: ThinkingStepsProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const id = React.useId();
  const line = React.useRef<HTMLSpanElement>(null);
  const current = steps.at(-1);
  const title = done ? summary : (current?.title ?? "Thinking");

  React.useEffect(() => {
    const node = line.current;
    if (!node || done || shimmer <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sweep = node.animate({ maskPosition: ["150% 0", "-50% 0"] }, { duration: shimmer * 1000, iterations: Infinity });
    const seen = new IntersectionObserver(([entry]) => (entry.isIntersecting ? sweep.play() : sweep.pause()));
    seen.observe(node);
    return () => {
      sweep.cancel();
      seen.disconnect();
    };
  }, [title, done, shimmer]);

  return (
    <div className={cn("w-full", className)} {...props}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="group -mx-3 flex h-11 max-w-[calc(100%+1.5rem)] items-center gap-2.5 rounded-xl px-3 text-left text-base outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="relative h-6 min-w-0 overflow-hidden">
          <span
            key={title}
            ref={line}
            className="block truncate leading-6 transition-[opacity,translate] duration-400 ease-out motion-reduce:transition-none starting:translate-y-full starting:opacity-0"
            style={done ? undefined : { maskImage: "linear-gradient(100deg, rgb(0 0 0 / 0.62) 35%, #000 50%, rgb(0 0 0 / 0.62) 65%)", maskSize: "200% 100%", maskPosition: "50% 0" }}
          >
            {title}
          </span>
        </span>
        <ChevronDownIcon size={16} className={cn("shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none", open && "rotate-180")} />
      </button>
      <span role="status" className="sr-only">
        {title}
      </span>
      <div id={id} inert={!open} className={cn("grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
        <ol className="min-h-0 overflow-hidden">
          {steps.map((step, i) => {
            const active = !done && i === steps.length - 1;
            return (
              <li key={i} className="relative flex gap-3.5 pb-5 transition-[opacity,translate] duration-400 first:pt-3 last:pb-1 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
                {i < steps.length - 1 && <span aria-hidden className={cn("absolute bottom-0 left-[0.5625rem] w-0.5 origin-top bg-border transition-[scale] duration-500 motion-reduce:transition-none starting:scale-y-0", i ? "top-5.5" : "top-8.5")} />}
                <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center">
                  {active ? (
                    <span className="size-2.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
                  ) : (
                    <CheckIcon size={16} className="text-muted-foreground transition-[scale] duration-300 motion-reduce:transition-none starting:scale-50" />
                  )}
                </span>
                <span className="min-w-0 text-sm leading-6">
                  <span className="font-medium">{step.title}</span>
                  {step.detail && <span className="block text-muted-foreground">{step.detail}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
