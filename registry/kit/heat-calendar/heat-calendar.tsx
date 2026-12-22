"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface HeatCalendarProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Values by day, with keys like "2026-03-14". */
  data: Record<string, number>;
  /** Last day shown, like "2026-12-20". */
  end: string;
  /** Most weeks to show. Narrow screens show fewer, always up to the last day. */
  weeks?: number;
  /** Size of a day, in pixels. */
  cell?: number;
  gap?: number;
  /** 0 starts weeks on Sunday, 1 on Monday. */
  weekStart?: number;
  locale?: string;
  /** Any CSS color for the busiest days. Quiet days are thinner mixes of it. */
  color?: string;
  /** Turns a value into words. */
  describe?: (value: number) => string;
}

const DAY = 86_400_000;
const key = (time: number) => new Date(time).toISOString().slice(0, 10);
const count = (value: number) => (value ? `${value} ${value === 1 ? "entry" : "entries"}` : "Nothing");
const shadeOf = (color: string, n: number) => (n ? `color-mix(in oklab, ${color} ${[0, 24, 48, 74, 100][n]}%, var(--muted))` : "var(--muted)");

/** A year of days at a glance. It shows as many weeks as fit and reads each day out in words. */
export function HeatCalendar({
  data,
  end,
  weeks = 53,
  cell = 14,
  gap = 3,
  weekStart = 1,
  locale = "en-US",
  color = "var(--primary)",
  describe = count,
  className,
  "aria-label": label = "Activity by day",
  ref,
  ...props
}: HeatCalendarProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const grid = React.useRef<HTMLDivElement>(null);
  const last = Date.parse(`${end}T00:00:00Z`);
  const [fit, setFit] = React.useState(weeks);
  const [day, setDay] = React.useState<number | null>(null);
  const [level, setLevel] = React.useState<number | null>(null);
  const gutter = 36;

  React.useLayoutEffect(() => {
    const node = root.current!;
    const measure = () => setFit(Math.max(4, Math.min(weeks, Math.floor((node.clientWidth - gutter + gap) / (cell + gap)))));
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    return () => resize.disconnect();
  }, [weeks, cell, gap]);

  const offset = (new Date(last).getUTCDay() - weekStart + 7) % 7;
  const first = last - ((fit - 1) * 7 + offset) * DAY;
  const format = React.useMemo(
    () => ({
      full: new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }),
      month: new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
    }),
    [locale],
  );
  const months = Array.from({ length: fit }, (_, w) => {
    const now = new Date(first + w * 7 * DAY);
    const before = new Date(first + (w - 1) * 7 * DAY);
    return (w === 0 && now.getUTCDate() < 15) || (w > 0 && now.getUTCMonth() !== before.getUTCMonth() && w < fit - 1) ? format.month.format(now) : "";
  });
  const say = (time: number) => `${describe(data[key(time)] ?? 0)} on ${format.full.format(time)}`;
  const focus = day ?? last;

  // Up to 371 cells. They are built once and kept, so moving over them redraws only the one you left and the one you reach.
  const rows = React.useMemo(() => {
    const top = Math.max(1, ...Object.values(data));
    return Array.from({ length: 7 }, (_, d) =>
      Array.from({ length: fit }, (_, w) => {
        const time = first + (w * 7 + d) * DAY;
        if (time > last) return <span key={w} style={{ width: cell }} />;
        const value = data[key(time)] ?? 0;
        const amount = value <= 0 ? 0 : Math.min(4, Math.ceil((value / top) * 4));
        const enter = () => setDay(time);
        return (
          <span
            key={key(time)}
            role="gridcell"
            data-day={key(time)}
            tabIndex={-1}
            aria-label={`${describe(value)} on ${format.full.format(time)}`}
            onPointerEnter={enter}
            onPointerDown={enter}
            onFocus={enter}
            className="shrink-0 rounded-[22%] outline-none transition-[opacity,scale] duration-300 hover:scale-125 focus-visible:scale-125 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            style={{ width: cell, height: cell, background: shadeOf(color, amount), opacity: level !== null && level !== amount ? 0.2 : undefined }}
          />
        );
      }),
    );
  }, [data, first, last, fit, cell, color, level, describe, format, setDay]);

  const move = (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = focus + step * DAY;
    if (next < first || next > last) return;
    setDay(next);
    grid.current?.querySelector<HTMLElement>(`[data-day="${key(next)}"]`)?.focus();
  };

  return (
    <div ref={root} className={cn("w-full overflow-x-clip [overflow-clip-margin:0.5rem] text-xs", className)} {...props}>
      <div className="w-fit" style={{ paddingLeft: gutter }}>
        <div aria-hidden className="mb-1.5 flex h-4 text-muted-foreground" style={{ gap }}>
          {months.map((name, w) => (
            <span key={w} className="overflow-visible whitespace-nowrap" style={{ width: cell }}>
              {name}
            </span>
          ))}
        </div>
      </div>
      <div ref={grid} role="grid" aria-label={label} onKeyDown={move} onPointerLeave={() => setDay(null)} className="flex w-fit flex-col" style={{ gap }}>
        {rows.map((cells, d) => (
          <div
            key={d}
            role="row"
            className="flex items-center transition-[opacity,translate] duration-500 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
            style={{ gap, height: cell, transitionDelay: `${d * 45}ms` }}
          >
            <span role="rowheader" className="text-muted-foreground" style={{ width: gutter - gap }}>
              <span className={d % 2 ? "sr-only" : undefined}>{format.weekday.format(first + d * DAY)}</span>
            </span>
            {cells.map((item) => (item.key === key(focus) ? React.cloneElement(item, { tabIndex: 0 }) : item))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex min-h-6 flex-wrap items-center justify-between gap-x-6 gap-y-2" style={{ paddingLeft: gutter, maxWidth: gutter + fit * (cell + gap) }}>
        <p aria-hidden className="text-sm">{say(focus)}</p>
        <div aria-hidden className="flex items-center gap-1 text-muted-foreground" onPointerLeave={() => setLevel(null)}>
          <span className="mr-1">Less</span>
          {[0, 1, 2, 3, 4].map((n) => (
            <span key={n} onPointerEnter={() => setLevel(n)} className="rounded-[22%]" style={{ width: cell, height: cell, background: shadeOf(color, n) }} />
          ))}
          <span className="ml-1">More</span>
        </div>
      </div>
    </div>
  );
}
