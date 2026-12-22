"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface Slice {
  label: string;
  value: number;
  /** Any CSS color. Without one the slice takes the next from `colors`. */
  color?: string;
}

export interface FairSliceProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** Up to six reads well. Put the small ones together as one. */
  slices: Slice[];
  /** Runs with every value, in order, while a border is dragged. Give the new values back through `slices`. */
  onValuesChange?: (values: number[]) => void;
  /** Lets people drag the borders. What one slice loses, its neighbor gets. */
  editable?: boolean;
  /** Smallest move, in the unit of the values. */
  step?: number;
  /** Words in the middle, over the total. */
  label?: string;
  format?: (value: number) => string;
  colors?: string[];
  /** Width of the ring, as a share of its radius. */
  thickness?: number;
  /** Space between slices, in pixels. */
  gap?: number;
}

// Told apart by people who see fewer colors too, on white and on black.
const COLORS = ["#00958c", "#ee6832", "#4f74d9", "#cf8d0c", "#b4508e", "#7d7a75"];
const R = 100;
const TAU = Math.PI * 2;
const at = (angle: number, r: number) => `${(Math.sin(angle) * r).toFixed(3)} ${(-Math.cos(angle) * r).toFixed(3)}`;

/** One slice with even gaps: the sides stay parallel to the cut, so the gap is as wide inside as outside. */
function shape(from: number, to: number, outer: number, inner: number, gap: number) {
  const half = gap / 2;
  const cut = (r: number) => Math.min((to - from) / 2 - 0.0005, Math.asin(Math.min(1, half / r)));
  const [a, b] = [cut(outer), cut(inner)];
  const big = (off: number) => (to - from - off * 2 > Math.PI ? 1 : 0);
  return `M${at(from + a, outer)}A${outer} ${outer} 0 ${big(a)} 1 ${at(to - a, outer)}L${at(to - b, inner)}A${inner} ${inner} 0 ${big(b)} 0 ${at(from + b, inner)}Z`;
}

/** A donut chart you can redraw: pull on a border and one slice pays the other. */
export function FairSlice({ ref, slices, onValuesChange, editable = true, step = 10, label = "Total", format = (value) => value.toLocaleString("en-US"), colors = COLORS, thickness = 0.34, gap = 3, className, ...props }: FairSliceProps) {
  const svg = React.useRef<SVGSVGElement>(null);
  const [near, setNear] = React.useState<number | null>(null);
  const [grab, setGrab] = React.useState<number | null>(null);
  const values = slices.map((slice) => slice.value);
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  const ends = values.map((_, i) => (values.slice(0, i + 1).reduce((sum, value) => sum + value, 0) / total) * TAU);
  const inner = R * (1 - thickness);
  const shown = grab ?? near;
  const round = Math.min(5, (R - inner) / 5);
  const color = (i: number) => slices[i].color ?? colors[i % colors.length];

  /** Moves the border after slice `i`, so that slice becomes `value`. */
  const cut = (i: number, value: number) => {
    const both = values[i] + values[i + 1];
    const next = Math.max(step, Math.min(both - step, Math.round(value / step) * step));
    if (next === values[i]) return;
    onValuesChange?.(values.map((old, n) => (n === i ? next : n === i + 1 ? both - next : old)));
  };
  const pull = (event: React.PointerEvent, i: number) => {
    const box = svg.current!.getBoundingClientRect();
    const angle = Math.atan2(event.clientX - box.left - box.width / 2, box.top + box.height / 2 - event.clientY);
    const start = i ? ends[i - 1] : 0;
    // Read the turn as the nearest one to the border, so crossing the top does not jump.
    const now = ends[i] + ((((angle - ends[i] + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    cut(i, ((now - start) / TAU) * total);
  };

  return (
    <div className={cn("@container w-full", className)} {...props} ref={ref}>
      <div className="flex flex-col items-center gap-8 @xl:flex-row @xl:gap-12">
        <div className="relative aspect-square w-full max-w-80 shrink-0 select-none">
          <svg ref={svg} viewBox="-112 -112 224 224" className="size-full overflow-visible" role="presentation">
            {slices.map((slice, i) => (
              <path
                key={slice.label}
                d={shape((i ? ends[i - 1] : 0), ends[i], R + (shown === i ? 4 : 0) - round, inner + round, gap * 0.7 + round * 2)}
                fill={color(i)}
                stroke={color(i)}
                strokeWidth={round * 2}
                strokeLinejoin="round"
                className={cn("transition-opacity duration-200 motion-reduce:transition-none", shown !== null && shown !== i && grab === null && "opacity-35", grab !== null && i !== grab && i !== grab + 1 && "opacity-35")}
                onPointerEnter={() => setNear(i)}
                onPointerLeave={() => setNear(null)}
              />
            ))}
            {editable &&
              slices.slice(0, -1).map((slice, i) => {
                const middle = at(ends[i], (R + inner) / 2).split(" ");
                return (
                  <g
                    key={slice.label}
                    role="slider"
                    tabIndex={0}
                    aria-label={`Between ${slice.label} and ${slices[i + 1].label}`}
                    aria-valuemin={step}
                    aria-valuemax={values[i] + values[i + 1] - step}
                    aria-valuenow={values[i]}
                    aria-valuetext={`${slice.label} ${format(values[i])}, ${slices[i + 1].label} ${format(values[i + 1])}`}
                    transform={`translate(${middle[0]} ${middle[1]}) rotate(${((ends[i] * 180) / Math.PI).toFixed(2)})`}
                    className="group cursor-grab touch-none outline-none active:cursor-grabbing"
                    onFocus={(event) => event.target.matches(":focus-visible") && setGrab(i)}
                    onBlur={() => setGrab(null)}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      setGrab(i);
                    }}
                    onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && pull(event, i)}
                    onLostPointerCapture={() => setGrab(null)}
                    onKeyDown={(event) => {
                      const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
                      const to = event.key === "Home" ? step : event.key === "End" ? values[i] + values[i + 1] - step : by ? values[i] + by * step : null;
                      if (to === null) return;
                      event.preventDefault();
                      setGrab(i);
                      cut(i, to);
                    }}
                  >
                    <rect x={-13} y={-(R - inner) / 2 - 6} width={26} height={R - inner + 12} fill="transparent" />
                    <rect x={-3.5} y={-8} width={7} height={16} rx={3.5} className="fill-background stroke-foreground/25 transition-[scale] duration-200 group-hover:scale-125 group-focus-visible:stroke-ring group-focus-visible:stroke-3 motion-reduce:transition-none" strokeWidth={0.75} />
                  </g>
                );
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div className="max-w-[46%]">
              <p className="text-sm leading-5 text-muted-foreground">{shown === null ? label : slices[shown].label}</p>
              <p className="text-2xl font-semibold tracking-tight tabular-nums">{format(shown === null ? total : values[shown])}</p>
            </div>
          </div>
        </div>
        <ul className="w-full min-w-0 divide-y">
          {slices.map((slice, i) => (
            <li
              key={slice.label}
              onPointerEnter={() => setNear(i)}
              onPointerLeave={() => setNear(null)}
              className={cn("flex items-center gap-3 py-3 transition-opacity duration-200 motion-reduce:transition-none", (grab === null ? near !== null && near !== i : i !== grab && i !== grab + 1) && "opacity-55")}
            >
              <span aria-hidden className="size-3 shrink-0 rounded-sm" style={{ background: color(i) }} />
              <span className="min-w-0 flex-1 truncate">{slice.label}</span>
              <span className="font-medium tabular-nums">{format(slice.value)}</span>
              <span className="w-10 text-right text-sm text-muted-foreground tabular-nums">{Math.round((slice.value / total) * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
