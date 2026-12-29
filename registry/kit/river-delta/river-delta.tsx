"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface Stream {
  from: string;
  to: string;
  value: number;
}

export interface RiverDeltaProps extends Omit<React.ComponentProps<"figure">, "children"> {
  streams: Stream[];
  /** What the numbers are about. Names the chart for screen readers. */
  label: string;
  /** One color for each place the water starts, as hex. Further down they mix. */
  colors?: string[];
  /** Turns a number into words, such as "12 kg". */
  format?: (value: number) => string;
  /** Pixels from top to bottom. */
  height?: number;
  /** Pixels between two neighbors. */
  gap?: number;
  /** 0 draws straight streams, 1 long lazy bends. */
  bend?: number;
  /** Specks that float along, so you can see which way it runs. */
  drift?: boolean;
}

interface Place {
  name: string;
  value: number;
  column: number;
  y: number;
  high: number;
  color: Lab;
  into: Band[];
  out: Band[];
}
interface Band {
  from: Place;
  to: Place;
  value: number;
  /** Where it leaves and where it arrives, both at the top edge. */
  y0: number;
  y1: number;
  high: number;
}
type Lab = [number, number, number];

const COLORS = ["#00958c", "#ee6832", "#4f74d9", "#cf8d0c", "#b4508e", "#7d7a75"];
const BAR = 10;
/** A label needs about this much room, however thin its bar is. */
const LINE = 22;

/** Rivers of numbers. Colors mix where streams meet, so you can tell at the end where it all came from. */
export function RiverDelta({ ref, streams, label, colors = COLORS, format = (value) => value.toLocaleString("en"), height = 460, gap = 18, bend = 0.5, drift = true, className, ...props }: RiverDeltaProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const board = React.useRef<HTMLCanvasElement>(null);
  const id = React.useId();
  // Pointing at a place shows it for a moment. A click keeps it.
  const [near, setNear] = React.useState<string | null>(null);
  const [kept, setKept] = React.useState<string | null>(null);
  const lit = near ?? kept;
  const [tip, setTip] = React.useState<{ band: number; x: number; y: number; flip: boolean } | null>(null);
  const { places, bands, columns } = React.useMemo(() => layOut(streams, colors, height, gap), [streams, colors, height, gap]);
  const share = React.useMemo(() => trace(places, bands, lit), [places, bands, lit]);
  const shares = React.useRef(share);
  React.useEffect(() => void (shares.current = share));
  const far = 1000 / (columns - 1 || 1);
  const lazy = far * (0.1 + bend * 0.65);
  // A share of whole numbers is best told in whole numbers.
  const whole = streams.every(({ value }) => Number.isInteger(value));
  const tell = (value: number) => format(whole ? Math.round(value) : Number(value.toPrecision(3)));

  const path = (band: Band, part = 1) => {
    const [x0, x1] = [band.from.column * far, band.to.column * far];
    const reach = Math.min(lazy * (band.to.column - band.from.column), x1 - x0);
    const high = Math.max(1, band.high * part);
    const [a, b] = [band.y0 + (band.high - high) / 2, band.y1 + (band.high - high) / 2];
    return `M${x0} ${a}C${x0 + reach} ${a} ${x1 - reach} ${b} ${x1} ${b}v${high}C${x1 - reach} ${b + high} ${x0 + reach} ${a + high} ${x0} ${a + high}z`;
  };

  // Specks on the water. Pure decoration, so they get a canvas of their own and stop when nobody is looking.
  React.useEffect(() => {
    const canvas = board.current;
    const pen = canvas?.getContext("2d");
    if (!drift || !canvas || !pen) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const total = bands.reduce((sum, band) => sum + band.value, 0) || 1;
    const specks = bands.flatMap((band, i) => Array.from({ length: Math.max(2, Math.round((band.value / total) * 130)) }, () => ({ i, t: Math.random(), lane: Math.random(), pace: 0.8 + Math.random() * 0.5, size: 0.9 + Math.random() * 0.9 })));
    const tints = bands.map((band) => [css(band.from.color), css(mix([[band.from.color, 1], [band.to.color, 1]])), css(band.to.color)]);
    let [frame, last, wide, seen] = [0, 0, 0, false];
    const step = (now: number) => {
      const by = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      for (const speck of specks) {
        const band = bands[speck.i];
        const span = band.to.column - band.from.column;
        speck.t += (by * speck.pace * 0.13) / span;
        if (speck.t > 1) [speck.t, speck.lane] = [0, Math.random()];
        const part = shares.current ? shares.current.bands[speck.i] : 1;
        if (!part) continue;
        const [t, u] = [speck.t, 1 - speck.t];
        const [x0, x1] = [(band.from.column * far * wide) / 1000, (band.to.column * far * wide) / 1000];
        const reach = Math.min((lazy * span * wide) / 1000, x1 - x0);
        const x = u ** 3 * x0 + 3 * u * u * t * (x0 + reach) + 3 * u * t * t * (x1 - reach) + t ** 3 * x1;
        const ease = u ** 3 + 3 * u * u * t;
        const inside = (1 - part) / 2 + speck.lane * part;
        const y = (band.y0 * ease + band.y1 * (1 - ease)) + band.high * (0.06 + inside * 0.88);
        pen.globalAlpha = Math.min(1, t * 9, u * 9) * 0.9;
        pen.fillStyle = tints[speck.i][Math.min(2, Math.floor(t * 3))];
        pen.beginPath();
        pen.arc(x, y, speck.size, 0, 7);
        pen.fill();
      }
      frame = requestAnimationFrame(step);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      pen.clearRect(0, 0, canvas.width, canvas.height);
      if (!seen || calm.matches || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const resize = new ResizeObserver(() => {
      const sharp = Math.min(2, window.devicePixelRatio || 1);
      wide = canvas.clientWidth;
      [canvas.width, canvas.height] = [wide * sharp, height * sharp];
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    });
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      run();
    });
    resize.observe(canvas);
    watch.observe(canvas);
    document.addEventListener("visibilitychange", run);
    calm.addEventListener("change", run);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      document.removeEventListener("visibilitychange", run);
      calm.removeEventListener("change", run);
    };
  }, [bands, drift, lazy, far, height]);

  const move = (event: React.KeyboardEvent, place: Place) => {
    const side = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === "Escape") return [setNear, setKept].forEach((set) => set(null));
    if (!side && !step) return;
    event.preventDefault();
    const middle = (one: Place) => one.y + one.high / 2;
    const others = places.filter((one) => (side ? one.column === place.column + side : one.column === place.column && (middle(one) - middle(place)) * step! > 0));
    const next = others.sort((a, b) => Math.abs(middle(a) - middle(place)) - Math.abs(middle(b) - middle(place)))[0];
    if (next) document.getElementById(`${id}${places.indexOf(next)}`)?.focus();
  };
  const stop = lit ? places.findIndex((place) => place.name === lit) : 0;
  const shown = tip && bands[tip.band];

  return (
    <figure ref={root} aria-label={label} className={cn("@container relative w-full", className)} onPointerLeave={() => setTip(null)} {...props}>
      <div className="relative" style={{ height }}>
        <svg aria-hidden onClick={() => setKept(null)} viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" className="absolute inset-0 size-full transition-[clip-path] duration-1200 ease-out [clip-path:inset(0)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)]">
          <defs>
            {bands.map((band, i) => (
              <linearGradient key={i} id={`${id}g${i}`} gradientUnits="userSpaceOnUse" x1={band.from.column * far} x2={band.to.column * far} y1="0" y2="0">
                <stop stopColor={css(band.from.color)} />
                <stop offset="1" stopColor={css(band.to.color)} />
              </linearGradient>
            ))}
          </defs>
          {bands.map((band, i) => (
            <path
              key={i}
              d={path(band)}
              fill={`url(#${id}g${i})`}
              className="transition-opacity duration-300 motion-reduce:transition-none"
              style={{ opacity: share ? 0.12 : tip ? (tip.band === i ? 0.6 : 0.2) : 0.36 }}
              onPointerMove={(event) => {
                if (event.pointerType === "touch") return;
                const box = root.current!.getBoundingClientRect();
                setTip({ band: i, x: event.clientX - box.left, y: event.clientY - box.top, flip: event.clientX - box.left > box.width / 2 });
              }}
              onPointerLeave={() => setTip(null)}
            />
          ))}
          {/* What belongs to the chosen place, as thick as it really is. */}
          {share && bands.map((band, i) => share.bands[i] > 0 && <path key={`${lit}${i}`} d={path(band, share.bands[i])} fill={`url(#${id}g${i})`} className="pointer-events-none opacity-70 transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0" />)}
        </svg>
        <canvas ref={board} aria-hidden className="pointer-events-none absolute inset-0 size-full" />

        {places.map((place, i) => {
          const x = columns > 1 ? place.column / (columns - 1) : 0;
          const end = place.column === columns - 1 && columns > 1;
          const part = share ? share.places[i] : 1;
          return (
            <button
              key={place.name}
              type="button"
              id={`${id}${i}`}
              tabIndex={i === stop ? 0 : -1}
              aria-pressed={kept === place.name}
              onPointerEnter={(event) => event.pointerType === "mouse" && setNear(place.name)}
              onPointerLeave={() => setNear(null)}
              onFocus={(event) => event.currentTarget.matches(":focus-visible") && setNear(place.name)}
              onBlur={() => setNear(null)}
              onClick={() => setKept(kept === place.name ? null : place.name)}
              onKeyDown={(event) => move(event, place)}
              className={cn("group/place absolute flex items-center gap-2 before:absolute before:inset-x-0 before:top-1/2 before:h-full before:min-h-8 before:-translate-y-1/2 text-left text-sm leading-tight whitespace-nowrap outline-none", end && "flex-row-reverse text-right")}
              style={{ top: place.y, height: place.high, ...(end ? { right: 0 } : { left: `calc(${x * 100}% - ${x * BAR}px)` }) }}
            >
              <span className="h-full rounded-[3px] transition-opacity duration-300 group-focus-visible/place:ring-3 group-focus-visible/place:ring-ring/60 motion-reduce:transition-none" style={{ width: BAR, background: css(place.color), opacity: part ? 1 : 0.25 }} />
              {/* On a narrow screen the numbers wait until you ask, or they would sit on top of each other. */}
              <span className={cn("transition-opacity duration-300 [text-shadow:0_0_2px_var(--background),0_0_5px_var(--background),0_0_9px_var(--background)] motion-reduce:transition-none", place.high < 40 && "flex items-baseline gap-1.5", !part && "opacity-45")}>
                <span className="block font-medium">{place.name}</span>{" "}
                <span className={cn("block text-foreground/80", !(share && part) && "@max-2xl:sr-only")}>
                  {share && part > 0 && part < 0.999 ? (
                    <>
                      <span className="font-medium text-foreground">{tell(place.value * part)}</span>
                      <span className="@max-2xl:sr-only"> of {format(place.value)}</span>
                    </>
                  ) : (
                    format(place.value)
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {shown && !share && (
        <div
          className="pointer-events-none absolute z-10 rounded-xl border bg-popover px-3 py-2 text-sm whitespace-nowrap text-popover-foreground shadow-lg"
          style={{ left: tip.x, top: tip.y - 14, translate: `${tip.flip ? "-100%" : "0"} -100%` }}
        >
          <span className="font-medium">
            {shown.from.name} to {shown.to.name}
          </span>
          <span className="block text-muted-foreground">
            {format(shown.value)}, {Math.round((shown.value / shown.from.value) * 100)}% of {shown.from.name}
          </span>
        </div>
      )}

      {/* The numbers once more, for screen readers. A bare table would refuse to shrink and stretch the page. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {streams.map(({ from, to, value }) => (
              <tr key={`${from} ${to}`}>
                <th scope="row">{from}</th>
                <td>{to}</td>
                <td>{format(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** Puts every place in a column, sizes it by what flows through, and settles the order so few streams cross. */
function layOut(streams: Stream[], colors: string[], height: number, gap: number) {
  const byName = new Map<string, Place>();
  const at = (name: string) => {
    if (!byName.has(name)) byName.set(name, { name, value: 0, column: 0, y: 0, high: 0, color: [0, 0, 0], into: [], out: [] });
    return byName.get(name)!;
  };
  const bands = streams
    .filter((stream) => stream.value > 0 && stream.from !== stream.to)
    .map(({ from, to, value }) => {
      const band: Band = { from: at(from), to: at(to), value, y0: 0, y1: 0, high: 0 };
      band.from.out.push(band);
      band.to.into.push(band);
      return band;
    });
  const places = [...byName.values()];
  const sum = (list: Band[]) => list.reduce((all, band) => all + band.value, 0);
  places.forEach((place) => (place.value = Math.max(sum(place.into), sum(place.out))));

  // As far right as the longest way there. The loop is limited, in case the water runs in circles.
  for (let i = 0; i < places.length; i++) for (const { from, to } of bands) to.column = Math.min(places.length - 1, Math.max(to.column, from.column + 1));
  const columns = Math.max(0, ...places.map((place) => place.column)) + 1;
  places.forEach((place) => !place.out.length && (place.column = columns - 1));

  places.filter((place) => !place.into.length).forEach((place, i) => (place.color = toLab(colors[i % colors.length])));
  const order = [...places].sort((a, b) => a.column - b.column);
  order.forEach((place) => place.into.length && (place.color = mix(place.into.map((band) => [band.from.color, band.value]))));

  const rows = Array.from({ length: columns }, (_, i) => places.filter((place) => place.column === i));
  const room = (place: Place, scale: number) => Math.max(LINE, place.value * scale);
  let scale = Infinity;
  for (const row of rows) {
    // Thin ones take a whole line anyway, so what is left for the others shrinks a little each time.
    let one = height / (row.reduce((all, place) => all + place.value, 0) || 1);
    for (let i = 0; i < 12; i++) {
      const used = row.reduce((all, place) => all + room(place, one), 0) + gap * (row.length - 1);
      if (used > height) one *= Math.max(0.5, (height - gap * (row.length - 1)) / (used - gap * (row.length - 1)));
    }
    scale = Math.min(scale, one);
  }
  places.forEach((place) => (place.high = Math.max(2, place.value * scale)));
  bands.forEach((band) => (band.high = band.value * scale));

  const middle = (place: Place) => place.y + place.high / 2;
  const settle = (row: Place[]) => {
    row.sort((a, b) => middle(a) - middle(b));
    const rooms = row.map((place) => room(place, scale));
    let top = 0;
    row.forEach((place, i) => {
      const spare = (rooms[i] - place.high) / 2;
      place.y = Math.max(place.y, top + spare);
      top = place.y + place.high + spare + gap;
    });
    let floor = height;
    for (let i = row.length - 1; i >= 0; i--) {
      const spare = (rooms[i] - row[i].high) / 2;
      row[i].y = Math.min(row[i].y, floor - row[i].high - spare);
      floor = row[i].y - spare - gap;
    }
  };
  rows.forEach((row) => {
    let y = (height - row.reduce((all, place) => all + room(place, scale), 0) - gap * (row.length - 1)) / 2;
    row.forEach((place) => {
      place.y = y + (room(place, scale) - place.high) / 2;
      y += room(place, scale) + gap;
    });
  });
  for (let i = 0; i < 40; i++) {
    const back = i % 2 === 1;
    for (const row of back ? [...rows].reverse() : rows) {
      for (const place of row) {
        const list = back ? place.out : place.into;
        if (!list.length) continue;
        const goal = list.reduce((all, band) => all + middle(back ? band.to : band.from) * band.value, 0) / sum(list);
        place.y += (goal - middle(place)) * 0.6 * (1 - i / 50);
      }
      settle(row);
    }
  }
  places.forEach((place) => {
    let [a, b] = [place.y, place.y];
    [...place.out].sort((one, two) => middle(one.to) - middle(two.to)).forEach((band) => ([band.y0, a] = [a, a + band.high]));
    [...place.into].sort((one, two) => middle(one.from) - middle(two.from)).forEach((band) => ([band.y1, b] = [b, b + band.high]));
  });
  return { places, bands, columns };
}

/** How much of every place and stream belongs to the chosen one, if the water mixes evenly. */
function trace(places: Place[], bands: Band[], name: string | null) {
  const start = places.find((place) => place.name === name);
  if (!start) return null;
  const parts = new Map<Place, number>([[start, 1]]);
  const lots = new Map<Band, number>();
  const order = [...places].sort((a, b) => a.column - b.column);
  const walk = (list: Place[], near: "into" | "out", from: "from" | "to") => {
    for (const place of list) {
      if (place === start || !place[near].length) continue;
      let sum = 0;
      for (const band of place[near]) {
        const part = parts.get(band[from]) ?? 0;
        if (part) lots.set(band, part);
        sum += part * band.value;
      }
      if (sum) parts.set(place, sum / place.value);
    }
  };
  walk(order.filter((place) => place.column > start.column), "into", "from");
  walk(order.filter((place) => place.column < start.column).reverse(), "out", "to");
  return { places: places.map((place) => parts.get(place) ?? 0), bands: bands.map((band) => lots.get(band) ?? 0) };
}

/* Colors mix in OKLab, where halfway between two of them looks halfway. */
const toLab = (hex: string): Lab => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0514 * b, 0.2119 * r + 0.6807 * g + 0.1074 * b, 0.0883 * r + 0.2817 * g + 0.63 * b].map(Math.cbrt);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
};
const mix = (list: [Lab, number][]): Lab => {
  const whole = list.reduce((all, [, weight]) => all + weight, 0) || 1;
  return [0, 1, 2].map((i) => list.reduce((all, [color, weight]) => all + color[i] * weight, 0) / whole) as Lab;
};
const css = ([l, a, b]: Lab) => `oklab(${l.toFixed(3)} ${a.toFixed(3)} ${b.toFixed(3)})`;
