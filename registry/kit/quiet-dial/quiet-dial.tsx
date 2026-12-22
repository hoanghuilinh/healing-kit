"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface DialZone {
  /** Where the zone ends. The last one runs to `max`. */
  upTo: number;
  /** What being in it means, in a word or two. */
  label: string;
  color: string;
}

export interface QuietDialProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What is measured. */
  label: string;
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  zones: DialZone[];
  /** A mark on the rim, such as a goal or a limit. */
  goal?: number;
  /** What the mark is. */
  goalLabel?: string;
  /** How many ticks go around. */
  ticks?: number;
  format?: (value: number) => string;
}

const TURN = 260;

/** A reading on a ring of ticks, with one word that says whether it is a good one. */
export function QuietDial({ label, value, min = 0, max = 100, unit = "", zones, goal, goalLabel = "Goal", ticks = 53, format = (number) => number.toLocaleString("en"), className, style, ...props }: QuietDialProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const [seen, setSeen] = React.useState(false);
  const held = Math.min(max, Math.max(min, value));
  const zoneOf = (number: number) => zones.find((zone) => number <= zone.upTo) ?? zones[zones.length - 1];
  const zone = zoneOf(held);
  const share = (number: number) => (number - min) / (max - min);
  const lit = seen ? Math.max(1, Math.round(share(held) * (ticks - 1)) + 1) : 0;
  // Ticks change one after another, starting from the old reading.
  const [from, setFrom] = React.useState(0);
  const [shown, setShown] = React.useState(lit);
  if (shown !== lit) {
    setFrom(shown);
    setShown(lit);
  }

  React.useEffect(() => {
    const watch = new IntersectionObserver(([hit]) => hit.isIntersecting && setSeen(true), { threshold: 0.4 });
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, []);

  const angle = (at: number) => `${-TURN / 2 + at * TURN}deg`;

  return (
    <div className={cn("w-56 max-w-full", className)} style={style} {...props}>
      <div ref={root} role="meter" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={held} aria-valuetext={`${format(value)}${unit ? ` ${unit}` : ""}, ${zone.label}${goal === undefined ? "" : `. ${goalLabel} ${format(goal)}`}`} className="@container relative aspect-[1/0.86] w-full overflow-hidden">
        <div aria-hidden className="absolute inset-x-0 top-0 aspect-square">
          {Array.from({ length: ticks }, (_, i) => {
            const at = i / (ticks - 1);
            const on = i < lit;
            const edge = i === lit - 1;
            return (
              <span key={i} className="absolute inset-0" style={{ rotate: angle(at) }}>
                <span
                  className={cn("mx-auto block w-[1.6cqw] origin-top rounded-full transition-[background-color,height] duration-300 ease-out motion-reduce:transition-none", on ? "h-[11cqw]" : "h-[7cqw] bg-foreground/15", edge && "h-[15cqw]")}
                  style={{ backgroundColor: on ? zone.color : undefined, transitionDelay: `${Math.abs(i - from) * 11}ms` }}
                />
              </span>
            );
          })}
          {goal !== undefined && (
            <span className="absolute inset-[13cqw]" style={{ rotate: angle(share(goal)) }}>
              <span className="mx-auto mt-[4cqw] block size-[2.6cqw] rounded-full bg-foreground" />
            </span>
          )}
          <span className="absolute inset-0 grid place-content-center text-center">
            <span className="text-[23cqw] leading-none font-semibold tracking-tighter">{format(value)}</span>
            <span className="mt-[1.5cqw] text-[7cqw] leading-tight text-muted-foreground">{unit || "\u00a0"}</span>
          </span>
        </div>
      </div>
      <div aria-hidden className="-mt-2 text-center">
        <p className="flex items-center justify-center gap-2 font-medium">
          <span className="size-2.5 rounded-full transition-colors duration-500 motion-reduce:transition-none" style={{ backgroundColor: zone.color }} />
          {zone.label}
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-3 text-sm text-muted-foreground">
          {label}
          {goal !== undefined && (
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-foreground" />
              {goalLabel} {format(goal)}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
