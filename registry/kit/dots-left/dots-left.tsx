"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

const UNITS = { week: 604800, day: 86400, hour: 3600, minute: 60, second: 1 } as const;
type Unit = keyof typeof UNITS;

export interface DotsLeftProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** When it starts to count, in milliseconds or as a date. */
  from: number | Date;
  /** What it counts to. */
  until: number | Date;
  /** What one dot stands for. Left out, it takes the largest unit that still makes a field. */
  unit?: Unit;
  label: string;
  /** Said when the time comes. */
  done?: string;
  /** Size of a dot, in pixels. */
  dot?: number;
  color?: string;
  onDone?: () => void;
}

// One clock for the whole page.
let now = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
const beat = () => {
  now = Date.now();
  listeners.forEach((run) => run());
  timer = setTimeout(beat, 1000 - (Date.now() % 1000));
};
const subscribe = (run: () => void) => {
  listeners.add(run);
  if (listeners.size === 1) beat();
  return () => {
    listeners.delete(run);
    if (!listeners.size) clearTimeout(timer);
  };
};
const useCalm = () =>
  React.useSyncExternalStore(
    (run) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", run);
      return () => query.removeEventListener("change", run);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

/** Countdown you can see from across the room. Every dot is an hour, a minute or a second, and they drop away one by one. */
export function DotsLeft({ from, until, unit, label, done = "It is time", dot = 14, color = "#ee6832", onDone, className, style, ...props }: DotsLeftProps) {
  const time = React.useSyncExternalStore(subscribe, () => now, () => 0);
  const calm = useCalm();
  const [start, end] = [Number(from), Number(until)];
  const whole = Math.max(1, (end - start) / 1000);
  const each: Unit = unit ?? (Object.keys(UNITS) as Unit[]).find((one) => whole / UNITS[one] >= 40) ?? "second";
  // Up to 400 dots: more than that is a texture, not a number.
  const count = Math.min(400, Math.ceil(whole / UNITS[each]));
  const worth = whole / count;

  let left = time && end ? Math.max(0, Math.ceil((end - time) / 1000)) : whole;
  // People who asked for less motion get a new number once a minute.
  if (calm && left > 0) left = Math.ceil(left / 60) * 60;
  const over = Boolean(time && end) && left <= 0;
  const standing = Math.min(count, Math.ceil(left / worth));

  const finish = React.useEffectEvent(() => onDone?.());
  React.useEffect(() => {
    if (over) finish();
  }, [over]);

  const pad = (value: number) => String(Math.floor(value)).padStart(2, "0");
  const days = Math.floor(left / 86400);
  const clock = days ? `${days} ${days === 1 ? "day" : "days"} ${Math.floor((left % 86400) / 3600)} h` : left >= 3600 ? `${Math.floor(left / 3600)}:${pad((left % 3600) / 60)}:${pad(left % 60)}` : `${Math.floor(left / 60)}:${pad(left % 60)}`;

  return (
    <div className={cn("w-full", className)} style={{ "--dot": `${dot}px`, "--ink": color, ...style } as React.CSSProperties} {...props}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-muted-foreground">{label}</p>
        <p role="timer" className="text-4xl font-semibold tracking-tight">
          {over ? "0:00" : clock}
        </p>
      </div>
      <div className="relative mt-5">
        <div aria-hidden className="grid grid-cols-[repeat(auto-fill,var(--dot))] justify-between gap-[calc(var(--dot)*0.5)]">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className="size-(--dot) rounded-full bg-foreground/10">
              <span
                className={cn(
                  "block size-full rounded-full bg-(--ink) transition-[translate,scale,opacity] duration-700 ease-[cubic-bezier(0.5,0,0.9,0.6)] motion-reduce:transition-none",
                  // The next one to go gets restless.
                  i === standing - 1 && !over && "scale-75 duration-200",
                  i >= standing && !over && "translate-y-[260%] scale-50 opacity-0",
                )}
                // At the end they all come back at once, like a wave from the corner.
                style={over ? { transitionDelay: `${(i / count) * 500}ms`, transitionTimingFunction: "cubic-bezier(0.3, 1.5, 0.5, 1)" } : undefined}
              />
            </span>
          ))}
        </div>
        <p role="status" className="absolute inset-0 grid place-items-center">
          {over && <span className="rounded-full bg-background px-6 py-3 text-2xl font-semibold tracking-tight text-foreground shadow-lg transition-[opacity,scale] delay-300 duration-300 motion-reduce:transition-none starting:scale-90 starting:opacity-0">{done}</span>}
        </p>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        {worth === UNITS[each] ? `One dot is one ${each}.` : `${count} dots in all.`}
      </p>
    </div>
  );
}
