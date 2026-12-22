"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface MeasureBar {
  label: string;
  value: number;
  /** Small text under the label. */
  note?: string;
}

export interface MeasureUpProps extends Omit<React.ComponentProps<"div">, "children"> {
  bars: MeasureBar[];
  /** Name of the bar the others are held against. */
  against?: string | null;
  defaultAgainst?: string | null;
  onAgainstChange?: (label: string | null) => void;
  /** Longest first. */
  sorted?: boolean;
  /** Thickness of a bar, in pixels. */
  thickness?: number;
  format?: (value: number) => string;
  /** The bars, and the part that is longer than the one you picked. */
  color?: string;
  /** The part that is missing. */
  short?: string;
  /** What is measured. Read out with the list. */
  label?: string;
}

/** Bar chart you can hold a ruler to. Press a bar, and the others show how much more or less they are. */
export function MeasureUp({ bars, against: controlled, defaultAgainst = null, onAgainstChange, sorted = false, thickness = 22, format = (value) => value.toLocaleString("en-US"), color = "#00958c", short = "#ee6832", label = "Bars", className, style, ...props }: MeasureUpProps) {
  const [own, setOwn] = React.useState<string | null>(defaultAgainst);
  const picked = controlled === undefined ? own : controlled;
  const base = bars.find((bar) => bar.label === picked);
  const top = Math.max(...bars.map((bar) => bar.value), 1);
  const rows = sorted ? bars.toSorted((a, b) => b.value - a.value) : bars;
  const share = (value: number) => `${(Math.max(0, value) / top) * 100}%`;

  const pick = (next: string | null) => {
    setOwn(next);
    onAgainstChange?.(next);
  };
  const said = (value: number) => {
    const off = value - base!.value;
    return off ? `${format(Math.abs(off))} ${off > 0 ? "more" : "less"}` : "the same";
  };
  const slide = "transition-[width,left] duration-450 ease-[cubic-bezier(0.25,1,0.4,1)] motion-reduce:transition-none";

  return (
    <div className={cn("@container w-full text-sm", className)} style={{ "--more": color, "--short": short, ...style } as React.CSSProperties} {...props}>
      <ul aria-label={label} className="relative">
        {rows.map((bar) => {
          const mine = bar.label === picked;
          const off = base ? bar.value - base.value : 0;
          return (
            <li key={bar.label}>
              <button
                type="button"
                aria-pressed={mine}
                onClick={() => pick(mine ? null : bar.label)}
                className="group/bar grid min-h-11 w-full grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-x-4 rounded-lg px-2 py-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 @max-md:grid-cols-1 @max-md:gap-y-1.5"
              >
                <span className="flex min-w-0 items-baseline justify-between gap-3 @md:block">
                  <span className={cn("block truncate", mine && "font-semibold")}>{bar.label}</span>
                  {bar.note && <span className="block truncate text-xs text-muted-foreground">{bar.note}</span>}
                </span>
                <span className="relative block pr-28">
                  <span aria-hidden className="relative block" style={{ height: thickness }}>
                    {/* What both of them have, then what is over or missing. */}
                    <span className={cn("absolute inset-y-0 left-0 rounded-r-[4px] bg-(--more)", slide, base && !mine && "opacity-40")} style={{ width: share(base ? Math.min(bar.value, base.value) : bar.value) }} />
                    <span className={cn("absolute inset-y-0 rounded-r-[4px] bg-(--more)", slide)} style={{ left: share(base?.value ?? bar.value), width: share(off) }} />
                    <span className={cn("absolute inset-y-0 rounded-r-[4px] border-2 border-dashed border-(--short)", slide, off >= 0 && "opacity-0")} style={{ left: share(bar.value), width: share(-off) }} />
                    <span className="absolute inset-y-0 flex items-center whitespace-nowrap transition-[left] duration-450 ease-[cubic-bezier(0.25,1,0.4,1)] motion-reduce:transition-none" style={{ left: `calc(${share(Math.max(bar.value, base?.value ?? 0))} + 0.6rem)` }}>
                      <span className="font-medium">{base && !mine ? `${off > 0 ? "+" : off < 0 ? "\u2212" : ""}${format(Math.abs(off))}` : format(bar.value)}</span>
                      {base && !mine && <span className="ml-1.5 text-xs text-muted-foreground">{format(bar.value)}</span>}
                    </span>
                  </span>
                  <span className="sr-only">
                    {format(bar.value)}
                    {base && !mine && `, ${said(bar.value)} than ${base.label}`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {/* The ruler: one line through every row, at the end of the picked bar. */}
        <li aria-hidden className="pointer-events-none absolute inset-y-0 right-30 left-[calc(8.5rem+1.5rem)] @max-md:left-2">
          <span className={cn("absolute -inset-y-1 w-px bg-foreground transition-[left,opacity] duration-450 ease-[cubic-bezier(0.25,1,0.4,1)] motion-reduce:transition-none", !base && "opacity-0")} style={{ left: share(base?.value ?? 0) }} />
        </li>
      </ul>
    </div>
  );
}
