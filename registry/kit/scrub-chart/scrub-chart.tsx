"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ScrubChartPoint {
  /** Read out and shown above the chart, such as "March 14". */
  label: string;
  value: number;
}

export interface ScrubChartProps extends Omit<React.ComponentProps<"figure">, "children" | "title"> {
  title: string;
  data: ScrubChartPoint[];
  /** Intl.NumberFormat options: currency, unit, compact, decimals. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** Any CSS color for the line. */
  color?: string;
  /** Height of the plot, in pixels. */
  height?: number;
  /** Round the line between points. It never swings past the data. */
  smooth?: boolean;
}

const PAD = { top: 12, right: 10, bottom: 26, left: 52 };

/** Clean round steps that cover the data. */
function ticksFor(low: number, high: number) {
  const span = high - low || Math.abs(high) || 1;
  const base = 10 ** Math.floor(Math.log10(span / 3));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * base).find((n) => span / n <= 4) ?? base * 10;
  const from = Math.floor(low / step) * step;
  return Array.from({ length: Math.ceil((high - from) / step + 1e-9) + 1 }, (_, i) => from + i * step);
}

/** Line through the points. Smooth uses slopes that keep every rise a rise (Fritsch and Carlson). */
function linePath(points: [number, number][], smooth: boolean) {
  if (!smooth || points.length < 3) return points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => {
    const [a, b] = [slope[i - 1] ?? slope[i], slope[i] ?? slope[i - 1]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return points.reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = points[i - 1];
    const third = (x - px) / 3;
    return `${d}C${px + third} ${py + lean[i - 1] * third} ${x - third} ${y - lean[i] * third} ${x} ${y}`;
  }, "");
}

/** A line chart you can read with a finger. Move to see a day, drag to measure the change between two. */
export function ScrubChart({ title, data, format, locale = "en-US", color = "var(--primary)", height = 240, smooth = true, className, ...props }: ScrubChartProps) {
  const plot = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const [width, setWidth] = React.useState(640);
  const [at, setAt] = React.useState<number | null>(null);
  const [from, setFrom] = React.useState<number | null>(null);
  const last = data.length - 1;

  React.useLayoutEffect(() => {
    const node = plot.current!;
    const measure = () => setWidth(node.clientWidth);
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    return () => resize.disconnect();
  }, []);

  const values = data.map((point) => point.value);
  const ticks = ticksFor(Math.min(0, ...values) < 0 || Math.min(...values) < Math.max(...values) * 0.5 ? Math.min(0, ...values) : Math.min(...values), Math.max(...values));
  const [low, high] = [ticks[0], ticks.at(-1)!];
  const x = (i: number) => PAD.left + (i / Math.max(1, last)) * (width - PAD.left - PAD.right);
  const y = (value: number) => PAD.top + (1 - (value - low) / (high - low)) * (height - PAD.top - PAD.bottom);
  const line = linePath(data.map((point, i) => [x(i), y(point.value)]), smooth);
  const base = y(Math.max(low, 0));

  const full = new Intl.NumberFormat(locale, format);
  const short = new Intl.NumberFormat(locale, { ...format, notation: high >= 10000 ? "compact" : "standard", maximumFractionDigits: high < 10 ? 1 : high >= 10000 ? 1 : 0, minimumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1 });

  const now = Math.min(at ?? last, last);
  const range = from !== null && from !== now ? [Math.min(from, now), Math.max(from, now)] : null;
  const change = range && data[range[0]].value ? data[range[1]].value / data[range[0]].value - 1 : null;
  const headline = range ? (change === null ? "No change to show" : percent.format(change)) : full.format(data[now]?.value ?? 0);
  const caption = range ? `${data[range[0]].label} to ${data[range[1]].label}` : (data[now]?.label ?? "");

  const nearest = (event: React.PointerEvent) => {
    const box = plot.current!.getBoundingClientRect();
    return Math.max(0, Math.min(last, Math.round(((event.clientX - box.left - PAD.left) / (width - PAD.left - PAD.right)) * last)));
  };
  const clear = () => {
    setAt(null);
    setFrom(null);
  };
  // As many date labels as fit without touching, always with the first and the last.
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor((width - PAD.left) / 110))));

  return (
    <figure className={cn("relative w-full min-w-0", className)} {...props}>
      <figcaption className="mb-4">
        <span className="block text-sm text-muted-foreground">{title}</span>
        <span className="mt-1 block text-3xl font-semibold tracking-tight">{headline}</span>
        <span className="block text-sm text-muted-foreground">{caption}</span>
      </figcaption>
      <div
        ref={plot}
        role="slider"
        tabIndex={0}
        aria-label={`${title}. Arrow keys move through it, Shift and arrow keys measure a change.`}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={now}
        aria-valuetext={`${headline}, ${caption}`}
        className="relative cursor-crosshair touch-pan-y overflow-hidden rounded-lg outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50"
        onPointerDown={(event) => {
          if (event.button) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const spot = nearest(event);
          setFrom(spot);
          setAt(spot);
        }}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse" && !event.buttons) return;
          if (!event.buttons) setFrom(null);
          setAt(nearest(event));
        }}
        onPointerUp={(event) => event.pointerType !== "mouse" && clear()}
        onPointerCancel={clear}
        onPointerLeave={clear}
        onBlur={clear}
        onKeyDown={(event) => {
          const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last }[event.key];
          if (event.key === "Escape") return clear();
          if (next === undefined) return;
          event.preventDefault();
          setFrom(event.shiftKey ? (from ?? now) : null);
          setAt(Math.max(0, Math.min(last, next)));
        }}
      >
        <svg aria-hidden width={width} height={height} className="block text-xs">
          <defs>
            <clipPath id={`${id}clip`}>
              <rect x={range ? x(range[0]) : 0} y={0} width={range ? x(range[1]) - x(range[0]) : 0} height={height} />
            </clipPath>
          </defs>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className="stroke-border" />
              <text x={PAD.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted-foreground">
                {short.format(tick)}
              </text>
            </g>
          ))}
          {data.map((point, i) =>
            (i % every === 0 && last - i >= every * 0.7) || i === last ? (
              <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} className="fill-muted-foreground">
                {point.label}
              </text>
            ) : null,
          )}
          <path d={`${line}L${x(last)} ${base}L${x(0)} ${base}Z`} fill={color} opacity={0.1} />
          <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" opacity={range ? 0.35 : 1} />
          {range && (
            <g clipPath={`url(#${id}clip)`}>
              <path d={`${line}L${x(last)} ${base}L${x(0)} ${base}Z`} fill={color} opacity={0.18} />
              <path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />
            </g>
          )}
          {(range ?? [now]).map((i) => (
            <g key={i}>
              {at !== null && <line x1={x(i)} x2={x(i)} y1={PAD.top} y2={height - PAD.bottom} className="stroke-muted-foreground" />}
              <circle cx={x(i)} cy={y(data[i]?.value ?? 0)} r={5} fill={color} className="stroke-background" strokeWidth={2} />
            </g>
          ))}
        </svg>
      </div>
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <tbody>
            {data.map((point) => (
              <tr key={point.label}>
                <th scope="row">{point.label}</th>
                <td>{full.format(point.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
