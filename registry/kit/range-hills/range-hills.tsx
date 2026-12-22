"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface RangeHillsProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** Every price, or any other number people filter by. The hills are drawn from these. */
  values: number[];
  value?: [number, number];
  defaultValue?: [number, number];
  onChange?: (range: [number, number]) => void;
  /** Ends of the scale. Default comes from the values. */
  min?: number;
  max?: number;
  step?: number;
  /** How many bars to draw. */
  bars?: number;
  /** Height of the tallest bar, in pixels. */
  height?: number;
  /** How tall a bar outside the range stays, from 0 to 1. */
  rest?: number;
  /** What the filter is about, such as "Price". */
  label?: string;
  /** What is being counted, one and many. */
  noun?: [string, string];
  format?: (value: number) => string;
}

/** A two-ended filter that shows what is left. The bars you leave out sink, and the count follows. */
export function RangeHills({
  ref,
  values,
  value: controlled,
  defaultValue,
  onChange,
  min: low,
  max: high,
  step = 1,
  bars = 40,
  height = 96,
  rest = 0.3,
  label = "Price",
  noun = ["result", "results"],
  format = (value) => value.toLocaleString("en-US"),
  className,
  ...props
}: RangeHillsProps) {
  const track = React.useRef<HTMLDivElement>(null);
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const min = low ?? Math.floor(Math.min(...values) / step) * step;
  const max = high ?? Math.ceil(Math.max(...values) / step) * step;
  const [inner, setInner] = React.useState<[number, number]>(defaultValue ?? [min, max]);
  const [from, to] = controlled ?? inner;
  const grab = React.useRef<{ part: "from" | "to" | "both"; at: number; from: number; to: number } | null>(null);
  const [held, setHeld] = React.useState<string | null>(null);

  const span = max - min || 1;
  const snap = (number: number) => Math.min(max, Math.max(min, Math.round(number / step) * step));
  const set = (a: number, b: number) => {
    if (a === from && b === to) return;
    setInner([a, b]);
    onChange?.([a, b]);
  };
  const setEnd = (part: "from" | "to", number: number) => (part === "from" ? set(Math.min(snap(number), to), to) : set(from, Math.max(snap(number), from)));

  const heights = React.useMemo(() => {
    const bins = new Array<number>(bars).fill(0);
    for (const value of values) if (value >= min && value <= max) bins[Math.min(bars - 1, Math.floor(((value - min) / span) * bars))]++;
    const top = Math.max(1, ...bins);
    return bins.map((count) => (count ? Math.max(0.06, count / top) : 0));
  }, [values, bars, min, max, span]);
  const count = values.filter((value) => value >= from && value <= to).length;
  const at = (number: number) => ((number - min) / span) * 100;

  const valueAt = (x: number) => {
    const box = track.current!.getBoundingClientRect();
    return min + ((x - box.left) / box.width) * span;
  };
  const down = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    const here = valueAt(event.clientX);
    const part = (event.target as HTMLElement).closest<HTMLElement>("[data-end]")?.dataset.end as "from" | "to" | undefined;
    const near = Math.abs(here - from) < Math.abs(here - to) || (from === to && here < from) ? "from" : "to";
    // Between the ends you move both. Outside, the nearer end comes to you.
    const what = part ?? (here > from && here < to && to - from < span ? "both" : near);
    grab.current = { part: what, at: here, from, to };
    setHeld(what);
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!part && what !== "both") setEnd(what, here);
  };
  const move = (event: React.PointerEvent) => {
    const start = grab.current;
    if (!start) return;
    const here = valueAt(event.clientX);
    if (start.part !== "both") {
      // Thumbs that sit on top of each other: the way you pull decides which one you hold.
      if (start.from === start.to && here !== start.at) start.part = here < start.from ? "from" : "to";
      return setEnd(start.part, here);
    }
    const by = Math.min(max - start.to, Math.max(min - start.from, here - start.at));
    const first = snap(start.from + by);
    set(first, Math.min(max, first + (start.to - start.from)));
  };
  const drop = () => {
    grab.current = null;
    setHeld(null);
  };
  const keys = (part: "from" | "to") => (event: React.KeyboardEvent) => {
    const now = part === "from" ? from : to;
    const page = Math.max(step, Math.round(span / 10 / step) * step);
    const steps: Record<string, number> = { ArrowRight: now + step, ArrowUp: now + step, ArrowLeft: now - step, ArrowDown: now - step, PageUp: now + page, PageDown: now - page, Home: min, End: max };
    const next = steps[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setEnd(part, next);
  };

  return (
    <div ref={root} role="group" aria-label={label} className={cn("w-full select-none", className)} {...props}>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium">{label}</span>
        <span aria-live="polite" className="text-muted-foreground tabular-nums">
          {count} {count === 1 ? noun[0] : noun[1]}
        </span>
      </div>
      <div
        ref={track}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={drop}
        className={cn("relative mx-3.5 mt-4 touch-pan-y pb-5.5", held === "both" ? "cursor-grabbing" : "cursor-pointer")}
      >
        <div aria-hidden className="flex items-end gap-px sm:gap-0.5" style={{ height }}>
          {heights.map((share, i) => {
            const middle = min + ((i + 0.5) / bars) * span;
            const inside = middle >= from && middle <= to;
            return (
              <span
                key={i}
                className={cn("h-full min-w-0 flex-1 origin-bottom rounded-t-[3px] transition-[scale,background-color] duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none", inside ? "bg-primary" : "bg-foreground/20 ease-out")}
                style={{ scale: `1 ${share * (inside ? 1 : rest)}` }}
              />
            );
          })}
        </div>
        <div className="relative h-px bg-border">
          <span aria-hidden className="absolute -top-px h-[3px] rounded-full bg-primary" style={{ left: `${at(from)}%`, right: `${100 - at(to)}%` }} />
          {(["from", "to"] as const).map((part) => {
            const now = part === "from" ? from : to;
            return (
              <span
                key={part}
                data-end={part}
                role="slider"
                tabIndex={0}
                aria-label={part === "from" ? `Lowest ${label.toLowerCase()}` : `Highest ${label.toLowerCase()}`}
                aria-valuemin={part === "from" ? min : from}
                aria-valuemax={part === "from" ? to : max}
                aria-valuenow={now}
                aria-valuetext={format(now)}
                onKeyDown={keys(part)}
                className="absolute top-0 grid size-11 -translate-1/2 cursor-grab touch-none place-items-center rounded-full outline-none active:cursor-grabbing [&:focus-visible>span]:ring-4 [&:focus-visible>span]:ring-ring/50"
                style={{ left: `${at(now)}%` }}
              >
                <span className={cn("size-6 rounded-full border-2 border-primary bg-background shadow-sm transition-[scale] duration-150 motion-reduce:transition-none", held === part && "scale-120")} />
              </span>
            );
          })}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm text-muted-foreground">
        <Exact key={`from${from}`} label={`Lowest ${label.toLowerCase()}, type it`} value={from} format={format} onSet={(number) => setEnd("from", number)} />
        to
        <Exact key={`to${to}`} label={`Highest ${label.toLowerCase()}, type it`} value={to} format={format} onSet={(number) => setEnd("to", number)} />
      </div>
    </div>
  );
}

/** For people who know the number they want. */
function Exact({ label, value, format, onSet }: { label: string; value: number; format: (value: number) => string; onSet: (value: number) => void }) {
  const [text, setText] = React.useState(format(value));
  const done = () => {
    const number = Number(text.replace(/[^\d.-]/g, ""));
    if (text.trim() && Number.isFinite(number)) onSet(number);
    setText(format(value));
  };
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      value={text}
      onChange={(event) => setText(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={done}
      onKeyDown={(event) => event.key === "Enter" && done()}
      className="h-11 w-full min-w-0 rounded-xl border border-input bg-transparent px-3 text-base text-foreground tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
    />
  );
}
