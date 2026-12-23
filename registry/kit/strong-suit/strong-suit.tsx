"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export type StrongSuitView = "shape" | "bars";
export interface StrongSuitThing {
  name: string;
  /** One number for each trait, in the same order. */
  values: number[];
  color?: string;
}

export interface StrongSuitProps extends Omit<React.ComponentProps<"figure">, "children"> {
  heading: React.ReactNode;
  /** What is looked at. Five to eight of them read best. */
  traits: string[];
  /** What is compared. Two or three, more would cover each other. */
  things: StrongSuitThing[];
  /** The highest number there is. */
  max?: number;
  view?: StrongSuitView;
  defaultView?: StrongSuitView;
  onViewChange?: (view: StrongSuitView) => void;
  /** How strongly the shapes are filled in, from 0 to 1. */
  fill?: number;
  /** Rings to read the numbers by. */
  rings?: number;
}

const COLORS = ["#00958c", "#ee6832", "#4f74d9", "#cf8d0c", "#b4508e"];
/** The drawing is this large, whatever that is on the screen. */
const [WIDE, TALL] = [100, 76];
const TURN = Math.PI * 2;
const mix = (a: number, b: number, by: number) => a + (b - a) * by;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

/**
 * The same drawing, round or straight or anywhere on the way. The line that all spokes start from is bent until its ends meet:
 * at 0 it has shrunk to the point in the middle, at 1 it is upright and the spokes lie next to each other.
 */
function bend(open: number, count: number) {
  const round = (1 - open) * TURN;
  const long = 70 * open;
  const from = mix(WIDE / 2, 26, open);
  const reach = mix(28, 64, open ** 1.6) * (1 - 0.3 * Math.sin(open * Math.PI));
  const tilt = (Math.PI / 2 - Math.PI / count) * (1 - open);
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  const raw = (along: number, out: number, aside = 0): [number, number] => {
    const angle = along * round;
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
    const flat = Math.abs(angle) < 1e-4;
    const x = (flat ? 0 : (-long * along * (1 - ux)) / angle) + ux * out * reach - uy * aside;
    const y = (flat ? long * along : (long * along * uy) / angle) + uy * out * reach + ux * aside;
    return [from + x * cos - y * sin, TALL / 2 + x * sin + y * cos];
  };
  // Halfway it would stick out, so there it moves over and makes itself a little smaller.
  const edge = Array.from({ length: 50 }, (_, i) => raw((i >> 1) / 24 - 0.5, i % 2));
  const fit = [WIDE - 4, TALL].map((most, axis) => {
    const [low, high] = [Math.min(...edge.map((point) => point[axis])), Math.max(...edge.map((point) => point[axis]))];
    return { mid: (low + high) / 2, size: Math.min(1, (most - 4) / (high - low)), most };
  });
  const size = Math.min(fit[0].size, fit[1].size);
  const [left, top] = fit.map(({ mid, most }, axis) => {
    const half = (Math.max(...edge.map((point) => point[axis])) - mid) * size;
    return clamp(mid, 2 + half, most - 2 - half) - mid * size;
  });
  /** Along the line from -0.5 to 0.5, out along the spoke from 0 to 1, and a little to the side of it. */
  const spot = (along: number, out: number, aside = 0): [number, number] => {
    const [x, y] = raw(along, out, aside);
    return [left + x * size, top + y * size];
  };
  return { spot, reach };
}
const place = (i: number, count: number) => (i + 0.5) / count - 0.5;
const write = ([x, y]: [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const line = (points: [number, number][]) => points.map((point, i) => (i ? "L" : "M") + write(point)).join("");

/** A radar chart to see what something is like, that unrolls into bars to see exactly how much. */
export function StrongSuit({ heading, traits, things, max = 10, view, defaultView = "shape", onViewChange, fill = 0.18, rings = 5, className, ...props }: StrongSuitProps) {
  const id = React.useId();
  const [own, setOwn] = React.useState<StrongSuitView>(defaultView);
  const shown = view ?? own;
  const goal = shown === "bars" ? 1 : 0;
  const [open, setOpen] = React.useState(goal);
  const [trait, setTrait] = React.useState(-1);
  const [thing, setThing] = React.useState(-1);
  const [off, setOff] = React.useState<string[]>([]);
  const pose = React.useRef({ at: goal, speed: 0 });

  React.useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (now: number) => {
      const by = Math.min(0.3, Math.max(0, (now - last) / 1000));
      last = now;
      const { at, speed } = pose.current;
      // A spring that never overshoots, worked out exactly, so a slow device only shows fewer frames of it.
      const [away, fade] = [at - goal, Math.exp(-6.5 * by)];
      const push = speed + 6.5 * away;
      const next = { at: goal + (away + push * by) * fade, speed: (speed - push * 6.5 * by) * fade };
      const there = calm.matches || (Math.abs(next.at - goal) < 0.0008 && Math.abs(next.speed) < 0.01);
      pose.current = there ? { at: goal, speed: 0 } : next;
      setOpen(pose.current.at);
      if (!there) frame = requestAnimationFrame(tick);
    };
    if (pose.current.at !== goal) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [goal]);

  const count = traits.length;
  const { spot, reach } = bend(open, count);
  const all = things.map((one, i) => ({ ...one, color: one.color ?? COLORS[i % COLORS.length], on: !off.includes(one.name), i }));
  const on = all.filter((one) => one.on);
  /** Bars of the same trait lie next to each other, with a little air between them. */
  const thick = Math.min(3, 52 / count / on.length);
  const aside = (nth: number) => (nth - (on.length - 1) / 2) * (thick + 0.6) * open;
  /** A bar that is round where it ends. */
  const bar = (at: number, out: number, middle: number) => {
    const half = (thick / 2) * clamp(open * 1.4 - 0.4);
    const soft = Math.min(half, 0.8);
    const to = (far: number, side: number) => write(spot(place(at, count), far, middle + side));
    const short = Math.max(0, out - soft / reach);
    return `M${to(0, -half)}L${to(short, -half)}Q${to(out, -half)} ${to(out, soft - half)}L${to(out, half - soft)}Q${to(out, half)} ${to(short, half)}L${to(0, half)}Z`;
  };
  const share = (value: number) => clamp(value / max);
  const straight = clamp((open - 0.55) / 0.45);
  // The words change places halfway, while nobody can read them.
  const words = clamp((Math.abs(open - 0.5) - 0.28) / 0.2);
  const circle = Array.from({ length: 73 }, (_, i) => i / 72 - 0.5);

  const told = (at: number) => on.map((one) => `${one.name} ${one.values[at]}`).join(", ");
  const apart = traits.map((_, at) => {
    const values = on.map((one) => one.values[at]);
    return Math.max(...values) - Math.min(...values);
  });
  const widest = apart.indexOf(Math.max(...apart));
  const best = on.length === 1 ? on[0].values.indexOf(Math.max(...on[0].values)) : -1;

  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [((event.clientX - box.left) / box.width) * WIDE, ((event.clientY - box.top) / box.height) * TALL];
    if (goal) return setTrait(clamp(Math.floor(((y - TALL / 2) / 70 + 0.5) * count), 0, count - 1));
    const [dx, dy] = [x - WIDE / 2, y - TALL / 2];
    setTrait(Math.hypot(dx, dy) < 3 ? -1 : (Math.round((Math.atan2(dy, dx) / TURN + 0.25) * count) + count) % count);
  };

  return (
    <figure aria-labelledby={id} className={cn("@container text-foreground", className)} {...props}>
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <span id={id} className="text-lg font-semibold tracking-tight text-balance">
          {heading}
        </span>
        <span role="radiogroup" aria-label="Show as" className="flex rounded-lg bg-muted p-0.5">
          {(["shape", "bars"] as const).map((one) => (
            <label key={one} className="relative flex h-8 cursor-pointer items-center rounded-md px-3 text-sm font-medium text-foreground/75 capitalize transition-colors hover:text-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-xs has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 dark:has-checked:bg-foreground/12">
              <input
                type="radio"
                name={`${id}view`}
                className="absolute inset-0 cursor-pointer appearance-none outline-none"
                checked={shown === one}
                onChange={() => {
                  setOwn(one);
                  onViewChange?.(one);
                }}
              />
              {one}
            </label>
          ))}
        </span>
      </figcaption>

      <div className="relative mt-3 touch-pan-y" style={{ aspectRatio: `${WIDE} / ${TALL}` }} onPointerMove={point} onPointerDown={point} onPointerLeave={(event) => event.pointerType === "mouse" && setTrait(-1)}>
        <svg aria-hidden viewBox={`0 0 ${WIDE} ${TALL}`} className="absolute inset-0 size-full [&_path]:[vector-effect:non-scaling-stroke]" fill="none" strokeLinejoin="round" strokeLinecap="round">
          {/* The rings straighten out into the lines of a ruler. */}
          {Array.from({ length: rings + 1 }, (_, i) => (
            <path key={i} d={line(circle.map((along) => spot(along, i / rings)))} className="stroke-foreground" strokeOpacity={i === rings ? 0.22 : 0.1} />
          ))}
          {traits.map((name, i) => (
            <path key={name} d={line([spot(place(i, count), 0), spot(place(i, count), 1)])} className="stroke-foreground transition-[stroke-opacity]" strokeOpacity={(i === trait ? 0.45 : 0.1) * (1 - straight)} />
          ))}
          {on.map((one, nth) => {
            const tips = one.values.map((value, i) => spot(place(i, count), share(value), aside(nth)));
            const feet = one.values.map((_, i) => spot(place(count - 1 - i, count), 0));
            const dim = thing >= 0 && thing !== one.i ? 0.22 : 1;
            return (
              <g key={one.name} stroke={one.color} className="transition-opacity duration-200" opacity={dim}>
                <path d={open ? line([...tips, ...feet]) + "Z" : line(tips) + "Z"} fill={one.color} fillOpacity={fill * (1 - straight)} stroke="none" />
                {/* Where the shape is cut open: gone as soon as it starts to move. */}
                {open > 0 && open < 0.12 && <path d={line([tips[count - 1], tips[0], feet[0]]) + "Z"} fill={one.color} fillOpacity={fill * (1 - open / 0.12)} stroke="none" />}
                <path d={line(tips) + (open ? "" : "Z")} strokeWidth={2} strokeOpacity={1 - straight} />
                {open > 0 && open < 0.12 && <path d={line([tips[count - 1], tips[0]])} strokeWidth={2} strokeOpacity={1 - open / 0.12} />}
                {tips.map((tip, i) => (
                  <React.Fragment key={i}>
                    {open > 0.05 && <path d={bar(i, share(one.values[i]), aside(nth))} fill={one.color} strokeWidth={1 - straight} opacity={trait >= 0 && trait !== i ? 1 - 0.55 * straight : 1} />}
                    <path d={`${line([tip])}h0.001`} strokeWidth={mix(i === trait ? 11 : 7, 0, straight)} className="transition-[stroke-width] duration-150" />
                  </React.Fragment>
                ))}
              </g>
            );
          })}
        </svg>

        {traits.map((name, i) => {
          const along = place(i, count);
          const [x, y] = open < 0.5 ? spot(along, 1.09) : spot(along, 0);
          const [cx, cy] = open < 0.5 ? [(x - spot(along, 0)[0]) / 30, (y - spot(along, 0)[1]) / 30] : [-1, 0];
          return (
            <button
              key={name}
              type="button"
              aria-label={`${name}: ${told(i)}`}
              onFocus={() => setTrait(i)}
              onBlur={() => setTrait(-1)}
              className={cn("absolute cursor-default rounded-md px-1.5 py-0.5 text-[13px] leading-5 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring", i === trait ? "font-medium text-foreground" : "text-foreground/75")}
              style={{ left: `${x.toFixed(2)}%`, top: `${((y / TALL) * 100).toFixed(2)}%`, translate: `${(clamp(cx, -1) * 50 - 50).toFixed(1)}% ${(clamp(cy, -1) * 50 - 50).toFixed(1)}%`, opacity: words.toFixed(2) }}
            >
              {name}
            </button>
          );
        })}
        {straight > 0 &&
          on.flatMap((one, nth) =>
            one.values.map((value, i) => {
              const [x, y] = spot(place(i, count), share(value), aside(nth));
              return (
                <span key={`${one.name}${i}`} aria-hidden className="pointer-events-none absolute -translate-y-1/2 pl-2 text-xs leading-none font-medium tabular-nums" style={{ left: `${x.toFixed(2)}%`, top: `${((y / TALL) * 100).toFixed(2)}%`, opacity: straight.toFixed(2) }}>
                  {value}
                </span>
              );
            }),
          )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <div className="-ml-2 flex flex-wrap">
          {all.map((one) => (
            <button
              key={one.name}
              type="button"
              aria-pressed={one.on}
              className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              onPointerEnter={() => one.on && setThing(one.i)}
              onPointerLeave={() => setThing(-1)}
              onClick={() => {
                // Something always stays on.
                if (one.on && on.length === 1) return;
                setOff((now) => (one.on ? [...now, one.name] : now.filter((name) => name !== one.name)));
                setThing(-1);
              }}
            >
              <span aria-hidden className={cn("size-3 rounded-full border-2 transition-colors", !one.on && "bg-transparent!")} style={{ background: one.color, borderColor: one.color }} />
              <span className={cn(!one.on && "text-foreground/60 line-through")}>{one.name}</span>
            </button>
          ))}
        </div>
        <p className="min-h-5 text-sm text-foreground/75">
          {trait >= 0 ? (
            <>
              <span className="font-medium text-foreground">{traits[trait]}</span> {told(trait)}
            </>
          ) : best >= 0 ? (
            `Strongest: ${traits[best].toLowerCase()}`
          ) : (
            `Furthest apart: ${traits[widest].toLowerCase()}`
          )}
        </p>
      </div>
    </figure>
  );
}
