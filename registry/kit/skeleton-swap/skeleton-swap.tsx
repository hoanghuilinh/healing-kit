"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SkeletonSwapProps extends React.ComponentProps<"div"> {
  loading: boolean;
  /** The real thing, once it is here. */
  children?: React.ReactNode;
  /** Your own component filled with made-up data. Its text, pictures and buttons become the grey shapes. Leave out to use the children. */
  sample?: React.ReactNode;
  /** Wait this long before showing the shapes, in milliseconds, so quick loads do not flash. */
  delay?: number;
  /** Seconds for the light to cross. 0 turns it off. */
  shine?: number;
  /** Any CSS color for the shapes. Use one you cannot see through. */
  color?: string;
  /** What screen readers hear while it loads. */
  label?: string;
}

// The color has to be solid: lines from nested elements land on top of each other.
// Every line of text gets a thick line through it, which follows its real length and wrapping.
// Put data-bone on anything else that should turn into one solid shape, and data-bone="off" on what should disappear.
const CSS = `
.kit-bones, .kit-bones * { color: transparent !important; caret-color: transparent !important; text-shadow: none !important; }
.kit-bones > :not([data-shine]), .kit-bones > :not([data-shine]) * { animation: none !important; }
.kit-bones * { text-decoration: line-through solid var(--bone) 0.72em !important; text-decoration-skip-ink: none; }
.kit-bones :is(img, video, canvas, svg, picture, iframe, button, input, textarea, select, progress, meter, [role="button"], [data-bone]) { background: var(--bone) !important; border-color: transparent !important; box-shadow: none !important; }
.kit-bones :is(button, input, textarea, select, [role="button"], [data-bone]), .kit-bones :is(button, [role="button"], [data-bone]) * { text-decoration-color: transparent !important; }
.kit-bones img { content: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"); }
.kit-bones video { object-position: -200vw 0 !important; }
.kit-bones svg { border-radius: 99px; }
.kit-bones svg *, .kit-bones ::placeholder, .kit-bones [data-bone="off"], .kit-bones :is(button, [data-bone]) svg { opacity: 0 !important; }
.kit-bones ::marker { color: var(--bone) !important; }
@keyframes kit-shine { from { transform: translateX(-100%); } 60%, to { transform: translateX(100%); } }`;

/** Loading shapes traced from your real layout, so nothing jumps when the content arrives and there is no second layout to keep up. */
export function SkeletonSwap({ loading, children, sample, delay = 150, shine = 2.2, color = "color-mix(in oklab, var(--foreground) 17%, var(--background))", label = "Loading", className, style, ...props }: SkeletonSwapProps) {
  return (
    <div aria-busy={loading} className={cn("relative", className)} style={{ ...style, "--bone": color } as React.CSSProperties} {...props}>
      <style href="kit-skeleton-swap" precedence="default">
        {CSS}
      </style>
      <span role="status" className="sr-only">
        {loading ? label : ""}
      </span>
      {loading ? (
        <div key="bones" aria-hidden inert className="kit-bones relative overflow-hidden transition-opacity duration-300 select-none motion-reduce:transition-none starting:opacity-0" style={{ transitionDelay: `${delay}ms` }}>
          {sample ?? children}
          {shine > 0 && (
            <span
              data-shine
              className="pointer-events-none absolute inset-0 motion-reduce:hidden"
              style={{ background: "linear-gradient(105deg, transparent 30%, color-mix(in oklab, var(--background) 65%, transparent) 50%, transparent 70%)", animation: `kit-shine ${shine}s cubic-bezier(0.4, 0, 0.4, 1) infinite` }}
            />
          )}
        </div>
      ) : (
        <div key="content" className="transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0">
          {children}
        </div>
      )}
    </div>
  );
}
