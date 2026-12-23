"use client";

import * as React from "react";
import { CheckIcon, Copy2Icon, EyeDropperIcon, PlusIcon, TrashIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface FadeStop {
  /** Hex color, such as `#ff9a52`. */
  color: string;
  /** Where it sits, from 0 to 100. */
  at: number;
  /**
   * The way to the next stop. Left out it goes straight, and `true` finds a way around the gray.
   * Two numbers pull the middle aside by hand, along a (green to red) and b (blue to yellow) of OKLab.
   */
  around?: true | [a: number, b: number];
}
export interface Fade {
  stops: FadeStop[];
  /** 0 changes at one pace. 1 leaves and reaches every stop slowly, so none of them shows as an edge. */
  soft?: number;
}

export interface SlowFadeProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  value?: Fade;
  defaultValue?: Fade;
  /** Hands over the fade, and the CSS that draws it in any browser. */
  onValueChange?: (fade: Fade, css: string) => void;
  /** Direction in the CSS, in degrees. 90 goes to the right. */
  angle?: number;
  /** The most stops there can be. */
  max?: number;
  /** Name of the field when it is part of a form. The value is the CSS. */
  name?: string;
}

type Lab = [l: number, a: number, b: number];
type Point = { at: number; lab: Lab };
type Bead = FadeStop & { id: number };

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;
/** The piece of the a and b plane that is on the map: its middle, and half of its size. All of sRGB fits in. */
const [EAST, NORTH, HALF] = [0.02, -0.057, 0.268];
/** Dots across the map, before it is drawn large. */
const DOTS = 64;
/** Closer to the middle than this, a color looks gray. */
const GRAY = 0.05;
/** Room left and right of the thread, in pixels, so the outer beads are not cut. */
const INSET = 26;
/** This far off the thread, a bead comes loose. */
const LOOSE = 64;
const EVENING: Fade = {
  stops: [
    { color: "#ffb45e", at: 0, around: true },
    { color: "#2d62c4", at: 72 },
    { color: "#111b3d", at: 100 },
  ],
  soft: 0.4,
};

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: Lab, b: Lab, t: number) => a.map((one, i) => mix(one, b[i], t)) as Lab;
const far = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const never = () => () => {};

/** OKLab to linear sRGB. Values outside 0 to 1 are colors a normal screen cannot show. */
function toLinear([l, a, b]: Lab) {
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
}
const fits = (rgb: number[]) => rgb.every((value) => value > -0.0002 && value < 1.0002);
const encode = (value: number) => 255 * (value <= 0.0031308 ? 12.92 * clamp(value) : 1.055 * clamp(value) ** (1 / 2.4) - 0.055);
const toRgb = (lab: Lab) => toLinear(lab).map(encode);
const toHex = (lab: Lab) => `#${toRgb(lab).map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
function toLab(hex: string): Lab {
  const code = hex.replace("#", "");
  const full = code.length === 3 ? [...code].map((one) => one + one).join("") : code;
  const [r, g, b] = [0, 2, 4].map((from) => {
    const value = parseInt(full.slice(from, from + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z, 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z, 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z];
}
/** The most colorful a lightness can get in one direction. */
function edge(l: number, turn: number) {
  let [low, high] = [0, 0.4];
  for (let i = 0; i < 13; i++) {
    const middle = (low + high) / 2;
    if (fits(toLinear([l, middle * Math.cos(turn), middle * Math.sin(turn)]))) low = middle;
    else high = middle;
  }
  return low;
}
/** The closest color of the same hue that a screen can show. */
function fit([l, a, b]: Lab): Lab {
  const safe = clamp(l, 0.02, 0.995);
  if (fits(toLinear([safe, a, b]))) return [safe, a, b];
  const turn = Math.atan2(b, a);
  const most = edge(safe, turn);
  return [safe, most * Math.cos(turn), most * Math.sin(turn)];
}
/** The darkest and the lightest this a and b can be. */
function reach(a: number, b: number, cusp: number): [number, number] {
  const there = (l: number) => fits(toLinear([l, a, b]));
  const inside = there(cusp) ? cusp : Array.from({ length: 32 }, (_, i) => 0.05 + i * 0.03).find(there);
  if (inside === undefined) return [cusp, cusp];
  const until = (out: number) => {
    let [good, bad] = [inside, out];
    for (let i = 0; i < 9; i++) if (there((good + bad) / 2)) good = (good + bad) / 2; else bad = (good + bad) / 2;
    return good;
  };
  return [until(0), until(1)];
}
const spot = (at: number) => ((at + 0.5) / DOTS - 0.5) * 2 * HALF;
type Coast = [turn: number, out: number, l: number];
type Atlas = { reaches: [number, number][]; coast: Coast[] };
const coastAt = (coast: Coast[], a: number, b: number) => coast.find(([turn]) => turn >= Math.atan2(b, a)) ?? coast[0];
let atlas: Atlas | undefined;
/** What there is at any lightness: for every dot of the map, and the outline of it all. It never changes, so it is made once. */
function survey(): Atlas {
  if (atlas) return atlas;
  // The strongest colors of a screen are those with one light full on and one off. They go all the way around.
  const ring = ["#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#ff0000"].map((hex) => toRgb(toLab(hex)));
  const coast = ring.slice(1).flatMap((to, i) =>
    Array.from({ length: 40 }, (_, k): Coast => {
      const hex = ring[i].map((value, at) => Math.round(mix(value, to[at], k / 40)).toString(16).padStart(2, "0")).join("");
      const [l, a, b] = toLab(hex);
      return [Math.atan2(b, a), Math.hypot(a, b), l];
    }),
  );
  coast.sort((one, two) => one[0] - two[0]);
  const reaches = Array.from({ length: DOTS * DOTS }, (_, i) => {
    const [a, b] = [EAST + spot(i % DOTS), NORTH - spot(Math.floor(i / DOTS))];
    return reach(a, b, coastAt(coast, a, b)[2]);
  });
  return (atlas = { reaches, coast });
}
/** Pulls the middle of a way out to where both ends keep their color. */
function detour(a: Lab, b: Lab): [number, number] {
  const [l, x, y] = between(a, b, 0.5);
  const [one, two] = [Math.atan2(a[2], a[1]), Math.atan2(b[2], b[1])];
  const half = Math.atan2(Math.sin(two - one), Math.cos(two - one)) / 2;
  // Right across the middle, both sides are as long. Take the one with more color.
  const turn = Math.abs(half) > 1.35 && edge(l, one + half + Math.PI) > edge(l, one + half) ? one + half + Math.PI : one + half;
  const chroma = Math.min(((Math.hypot(a[1], a[2]) + Math.hypot(b[1], b[2])) / 2) * 0.94, edge(l, turn));
  return [chroma * Math.cos(turn) - x, chroma * Math.sin(turn) - y];
}
/** The way from one stop to the next: straight, or a bow through a pulled middle. */
function way(from: FadeStop, to: FadeStop) {
  const [a, b] = [toLab(from.color), toLab(to.color)];
  const off = from.around === true ? detour(a, b) : (from.around ?? [0, 0]);
  const turn: Lab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2 * off[0], (a[2] + b[2]) / 2 + 2 * off[1]];
  return { a, b, off, turn, on: (t: number) => between(between(a, turn, t), between(turn, b, t), t) };
}
/** The whole fade, in steps too small to see. Every step looks equally big, whatever way it takes. */
function walk(stops: FadeStop[], soft: number, steps = 32): Point[] {
  return stops.flatMap((from, i) => {
    const to = stops[i + 1];
    if (!to) return [{ at: from.at, lab: toLab(from.color) }];
    const { on } = way(from, to);
    const marks = Array.from({ length: 41 }, (_, k) => on(k / 40));
    const walked = marks.reduce<number[]>((sum, mark, k) => [...sum, k ? sum[k - 1] + far(mark, marks[k - 1]) : 0], []);
    const all = walked[40] || 1;
    return Array.from({ length: steps }, (_, k) => {
      const t = k / steps;
      const want = mix(t, t * t * (3 - 2 * t), soft) * all;
      const past = Math.max(1, walked.findIndex((sum) => sum >= want));
      const part = (want - walked[past - 1]) / (walked[past] - walked[past - 1] || 1);
      return { at: mix(from.at, to.at, t), lab: fit(on((past - 1 + clamp(part)) / 40)) };
    });
  });
}
/** Leaves out every point that a browser would paint the same without. */
function thin(points: Point[]): Point[] {
  const [first, last] = [points[0], points[points.length - 1]];
  if (points.length < 3) return points;
  const [a, b] = [toRgb(first.lab), toRgb(last.lab)];
  const off = points.map(({ at, lab }) => {
    const t = (at - first.at) / (last.at - first.at || 1);
    return Math.max(...toRgb(lab).map((value, i) => Math.abs(value - mix(a[i], b[i], t))));
  });
  const worst = off.indexOf(Math.max(...off));
  if (off[worst] < 2.2) return [first, last];
  return [...thin(points.slice(0, worst + 1)), ...thin(points.slice(worst)).slice(1)];
}
const write = (points: Point[], place: (at: number) => string, paint = toHex) => points.map(({ at, lab }) => `${paint(lab)} ${place(at)}`).join(", ");

/** The CSS of a fade, with as few stops as it takes. Works in every browser, and on the server. */
export function fadeToCss({ stops, soft = 0 }: Fade, angle = 90) {
  const steps = 32;
  const points = walk(stops, soft, steps);
  const parts = stops.slice(1).map((_, i) => thin(points.slice(i * steps, (i + 1) * steps + 1)));
  const few = parts.flatMap((part, i) => (i ? part.slice(1) : part));
  return `linear-gradient(${angle}deg, ${write(few.length ? few : points, (at) => `${+at.toFixed(1)}%`)})`;
}

/** The dullest color on a way, and where that is. */
function dullest(from: FadeStop, to: FadeStop) {
  const { on } = way(from, to);
  let [least, at] = [Infinity, 0];
  for (let t = 0.08; t < 0.93; t += 0.02) {
    const [, x, y] = on(t);
    if (Math.hypot(x, y) < least) [least, at] = [Math.hypot(x, y), mix(from.at, to.at, t)];
  }
  return { least, at };
}
/** Where the way between two colorful stops comes close to gray, if it does. */
function grayAt(from: FadeStop, to: FadeStop) {
  const ends = Math.min(...[from, to].map(({ color }) => Math.hypot(...toLab(color).slice(1))));
  const { least, at } = dullest(from, to);
  return ends > GRAY && least < Math.min(GRAY, ends * 0.6) ? at : null;
}

const HUES: [number, string][] = [[18, "pink"], [42, "red"], [72, "orange"], [112, "yellow"], [160, "green"], [212, "teal"], [274, "blue"], [318, "purple"], [361, "pink"]];
function nameOf([l, a, b]: Lab) {
  const chroma = Math.hypot(a, b);
  if (l > 0.97) return "white";
  if (l < 0.16) return "black";
  const hue = chroma < 0.03 ? "gray" : HUES.find(([until]) => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 < until)![1];
  return `${l < 0.42 ? "dark " : l > 0.82 ? "light " : ""}${hue}`;
}

/** A gradient picker with a map of the way the colors take. Where a fade would turn gray in the middle, it can go around. */
export function SlowFade({ value, defaultValue = EVENING, onValueChange, angle = 90, max = 8, name, className, ...props }: SlowFadeProps) {
  const id = React.useId();
  const mark = (stops: FadeStop[]): Bead[] => [...stops].sort((a, b) => a.at - b.at).map((stop, i) => ({ ...stop, id: i }));
  const [beads, setBeads] = React.useState(() => mark((value ?? defaultValue).stops));
  const [soft, setSoft] = React.useState((value ?? defaultValue).soft ?? 0);
  const [chosen, setChosen] = React.useState(0);
  // Follow the value from outside, unless it is what was handed over a moment ago.
  const plain = (stops: FadeStop[], slow: number) => JSON.stringify([stops.map(({ color, at, around }) => [color, at, around ?? 0]), slow]);
  const [last, setLast] = React.useState(value);
  if (value !== last) {
    setLast(value);
    if (value && plain(value.stops, value.soft ?? 0) !== plain(beads, soft)) {
      setBeads(mark(value.stops));
      setSoft(value.soft ?? 0);
      setChosen(0);
    }
  }
  const now = beads.find((bead) => bead.id === chosen) ?? beads[0];
  const place = beads.indexOf(now);
  const color = toLab(now.color);
  const set = (next: Bead[], slow = soft) => {
    setBeads(next);
    setSoft(slow);
    const fade: Fade = { stops: next.map(({ color, at, around }) => (around ? { color, at, around } : { color, at })), soft: slow };
    onValueChange?.(fade, fadeToCss(fade, angle));
  };
  const change = (id: number, part: Partial<FadeStop>) => {
    const next = beads.map((bead) => (bead.id === id ? { ...bead, ...part } : bead));
    set(
      next.map((bead, i) => {
        const to = next[i + 1];
        // A bow pulled by hand for other colors can lead right into the gray. Then it is time to look for a new one.
        const lost = part.color && to && Array.isArray(bead.around) && dullest(bead, to).least < dullest({ ...bead, around: undefined }, to).least;
        return lost ? { ...bead, around: true } : bead;
      }),
    );
  };

  const [pulled, setPulled] = React.useState<{ id: number; y: number } | null>(null);
  /** The rest of the thread, going straight where one is gone. */
  const without = (gone?: Bead) => beads.filter((bead) => bead !== gone).map((bead) => (gone && bead === beads[beads.indexOf(gone) - 1] ? { ...bead, around: undefined } : bead));
  const loose = pulled && Math.abs(pulled.y) >= LOOSE ? pulled.id : null;
  // A bead that came off is gone already for everything there is to see.
  const live = without(beads.find((bead) => bead.id === loose));
  const points = walk(live, soft);
  const css = React.useMemo(() => fadeToCss({ stops: beads, soft }, angle), [beads, soft, angle]);
  const onStrip = (at: number) => `calc(${INSET}px + (100% - ${INSET * 2}px) * ${+(at / 100).toFixed(4)})`;
  const grays = live.slice(1).map((to, i) => grayAt(live[i], to));
  const gray = grays.find((at) => at !== null);
  const bent = live.slice(0, -1).some(({ around }) => around);

  // The thread and its beads.
  const strip = React.useRef<HTMLDivElement>(null);
  const atPointer = (x: number) => {
    const box = strip.current!.getBoundingClientRect();
    return clamp((x - box.left - INSET) / (box.width - INSET * 2)) * 100;
  };
  const slide = (bead: Bead, at: number) => {
    const i = beads.indexOf(bead);
    // Beads on a thread cannot pass each other.
    change(bead.id, { at: Math.round(clamp(at, (beads[i - 1]?.at ?? -1) + 1, (beads[i + 1]?.at ?? 101) - 1) * 10) / 10 });
  };
  const add = (at: number) => {
    const i = beads.findIndex((bead) => bead.at > at);
    if (beads.length >= max) return;
    const id = Math.max(...beads.map((bead) => bead.id)) + 1;
    const near = points.reduce((best, point) => (Math.abs(point.at - at) < Math.abs(best.at - at) ? point : best));
    const spot: Bead = { id, at: Math.round(at * 10) / 10, color: toHex(near.lab) };
    setChosen(id);
    if (i <= 0) return set(i ? [...beads, spot] : [spot, ...beads]);
    // The way is cut in two, and both halves keep their bow.
    const [from, to] = [beads[i - 1], beads[i]];
    const { a, b, turn, on } = way(from, to);
    let t = 0.5;
    for (let k = 0, best = Infinity; k <= 40; k++) if (far(on(k / 40), near.lab) < best) [best, t] = [far(on(k / 40), near.lab), k / 40];
    const cut = on(t);
    const bow = (one: Lab, middle: Lab, two: Lab): [number, number] => [(2 * middle[1] - one[1] - two[1]) / 4, (2 * middle[2] - one[2] - two[2]) / 4];
    const halves = from.around && [bow(a, between(a, turn, t), cut), bow(cut, between(turn, b, t), b)];
    set([...beads.slice(0, i - 1), { ...from, around: halves?.[0] }, { ...spot, around: halves?.[1] }, ...beads.slice(i)]);
  };
  const remove = (bead: Bead) => {
    if (beads.length < 3) return;
    const i = beads.indexOf(bead);
    const rest = without(bead);
    setChosen(rest[Math.min(i, rest.length - 1)].id);
    set(rest);
  };
  const thread = (width: string) => {
    const spots = [{ at: -100, y: 0 }, ...live.map(({ id, at }) => ({ at, y: pulled?.id === id ? pulled.y : 0 })), { at: 200, y: 0 }];
    return spots.slice(1).map((to, i) => <path key={i} d={`M${spots[i].at} ${spots[i].y}C${(spots[i].at + to.at) / 2} ${spots[i].y} ${(spots[i].at + to.at) / 2} ${to.y} ${to.at} ${to.y}`} vectorEffect="non-scaling-stroke" className={width} />);
  };

  // The map: every color there is at one lightness, with gray in the middle.
  const map = React.useRef<HTMLDivElement>(null);
  const board = React.useRef<HTMLCanvasElement>(null);
  const shown = React.useRef(color[0]);
  const level = color[0];
  React.useEffect(() => {
    const sheet = board.current!;
    const pen = sheet.getContext("2d")!;
    const small = document.createElement("canvas");
    [small.width, small.height] = [DOTS, DOTS];
    const image = new ImageData(DOTS, DOTS);
    const { reaches, coast } = survey();
    const paint = (l: number) => {
      const wide = sheet.clientWidth * 2;
      if (!wide) return;
      if (sheet.width !== wide) [sheet.width, sheet.height] = [wide, wide];
      reaches.forEach((range, i) => {
        // A color that does not come this light or this dark is shown as close to it as it gets.
        const [a, b] = [EAST + spot(i % DOTS), NORTH - spot(Math.floor(i / DOTS))];
        image.data.set([...toRgb([clamp(l, ...range), a, b]), 255], i * 4);
      });
      small.getContext("2d")!.putImageData(image, 0, 0);
      pen.clearRect(0, 0, wide, wide);
      pen.imageSmoothingQuality = "high";
      const here = coast.map(([turn]): [number, number] => [turn, edge(l, turn)]);
      for (const [alpha, outline] of [[0.2, coast], [1, here]] as const) {
        pen.save();
        pen.globalAlpha = alpha;
        pen.beginPath();
        for (const [turn, out] of outline) pen.lineTo((0.5 + (out * Math.cos(turn) - EAST) / HALF / 2) * wide, (0.5 - (out * Math.sin(turn) - NORTH) / HALF / 2) * wide);
        pen.clip();
        pen.drawImage(small, 0, 0, wide, wide);
        pen.restore();
      }
    };
    let frame = 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = () => {
      const left = level - shown.current;
      shown.current = calm || Math.abs(left) < 0.004 ? level : shown.current + left * 0.24;
      paint(shown.current);
      frame = shown.current === level ? 0 : requestAnimationFrame(step);
    };
    const resize = new ResizeObserver(() => frame || step());
    resize.observe(sheet);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [level]);
  /** Where a color is on the map, in percent. */
  const onMap = ([, a, b]: Lab) => [50 + ((a - EAST) / HALF) * 50, 50 - ((b - NORTH) / HALF) * 50].map((at) => +at.toFixed(2));
  const sits = (lab: Lab) => {
    const [left, top] = onMap(lab);
    return { left: `${left}%`, top: `${top}%` };
  };
  const grip = React.useRef<{ kind: "bead" | "way"; id: number; l: number } | null>(null);
  const moveOnMap = (event: React.PointerEvent) => {
    const box = map.current!.getBoundingClientRect();
    const [a, b] = [EAST + ((event.clientX - box.left) / box.width - 0.5) * 2 * HALF, NORTH - ((event.clientY - box.top) / box.height - 0.5) * 2 * HALF];
    const held = beads.find((bead) => bead.id === grip.current?.id);
    if (!held) return;
    if (grip.current!.kind === "bead") {
      // What is under the pointer is what you get, even when it takes another lightness.
      const turn = Math.atan2(b, a);
      const [, most, cusp] = coastAt(survey().coast, a, b);
      const out = Math.min(Math.hypot(a, b), most * 0.985);
      const [x, y] = [out * Math.cos(turn), out * Math.sin(turn)];
      return change(held.id, { color: toHex(fit([clamp(grip.current!.l, ...reach(x, y, cusp)), x, y])) });
    }
    const to = beads[beads.indexOf(held) + 1];
    const [, x, y] = between(toLab(held.color), toLab(to.color), 0.5);
    const off: [number, number] = [a - x, b - y];
    change(held.id, { around: Math.hypot(...off) < 0.012 ? undefined : [+off[0].toFixed(3), +off[1].toFixed(3)] });
  };

  const [typed, setTyped] = React.useState<string | null>(null);
  const wrong = typed !== null && !HEX.test(typed);
  const canPick = React.useSyncExternalStore(never, () => "EyeDropper" in window, () => false);
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  const button = cn("inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground aria-disabled:pointer-events-none aria-disabled:opacity-40", focus);
  const ball = "absolute rounded-full border-3 border-white shadow-[0_0_0_1px_#0003,0_2px_6px_#0006]";
  const range = cn(
    "block h-5 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-3 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-3 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_#0004,0_2px_6px_#0005]",
    focus,
  );

  return (
    <div role="group" aria-label="Gradient" className={cn("@container w-full max-w-2xl rounded-3xl border bg-card p-3 text-card-foreground", className)} {...props}>
      {name && <input type="hidden" name={name} value={css} />}
      <div
        ref={strip}
        onPointerDown={(event) => event.button === 0 && event.target === event.currentTarget && add(atPointer(event.clientX))}
        className="relative h-36 touch-pan-y rounded-xl select-none @lg:h-44"
        style={{ background: `linear-gradient(to right, ${write(points, onStrip)})`, cursor: beads.length < max ? "copy" : undefined }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-x-clip">
          <svg viewBox="0 0 100 1" preserveAspectRatio="none" className="absolute top-1/2 h-px overflow-visible fill-none" style={{ left: INSET, width: `calc(100% - ${INSET * 2}px)` }}>
            {thread("stroke-black/20 stroke-3")}
            {thread("stroke-white/90 stroke-[1.5]")}
          </svg>
        </span>
        {beads.map((bead) => {
          const off = pulled?.id === bead.id ? pulled.y : 0;
          const lab = toLab(bead.color);
          return (
            <span
              key={bead.id}
              role="slider"
              tabIndex={0}
              aria-label={`Stop ${beads.indexOf(bead) + 1} of ${beads.length}, ${nameOf(lab)}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={bead.at}
              aria-valuetext={`${bead.at}%`}
              aria-describedby={`${id}help`}
              onFocus={() => setChosen(bead.id)}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                setPulled({ id: bead.id, y: 0 });
              }}
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const box = strip.current!.getBoundingClientRect();
                const y = event.clientY - box.top - box.height / 2;
                // The last two stay on.
                const give = beads.length < 3 ? Math.sign(y) * 22 * (1 - Math.exp(-Math.abs(y) / 60)) : Math.abs(y) < 18 ? 0 : y;
                setPulled({ id: bead.id, y: give });
                if (Math.abs(give) < LOOSE) slide(bead, atPointer(event.clientX));
              }}
              onPointerUp={() => {
                if (loose === bead.id) remove(bead);
                setPulled(null);
              }}
              onPointerCancel={() => setPulled(null)}
              onKeyDown={(event) => {
                const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
                if (event.key === "Delete" || event.key === "Backspace") {
                  event.preventDefault();
                  const next = beads[beads.indexOf(bead) + 1] ?? beads[beads.indexOf(bead) - 1];
                  const nodes = strip.current!.querySelectorAll<HTMLElement>("[role=slider]");
                  if (beads.length > 2) nodes[beads.indexOf(next)].focus();
                  remove(bead);
                } else if (by || event.key === "Home" || event.key === "End") {
                  event.preventDefault();
                  slide(bead, by ? bead.at + by * (event.shiftKey ? 10 : 1) : event.key === "Home" ? 0 : 100);
                }
              }}
              className={cn(ball, "top-1/2 grid size-8 -translate-1/2 cursor-grab touch-none outline-none after:absolute after:-inset-2.5 focus-visible:ring-4 focus-visible:ring-ring active:cursor-grabbing", bead === now ? "z-10 scale-120" : "", pulled?.id === bead.id ? "z-20" : "transition-[scale,translate] duration-300 motion-reduce:transition-none", loose === bead.id && "opacity-60")}
              style={{ background: bead.color, left: onStrip(bead.at), translate: `-50% calc(-50% + ${off}px)` }}
            />
          );
        })}
      </div>
      <div aria-hidden className="mt-2 h-2.5 rounded-full" style={{ background: `linear-gradient(to right, ${live.map(({ color, at }) => `${color} ${onStrip(at)}`).join(", ")})` }} />
      <div className="mt-3 flex flex-wrap items-center gap-2 pl-1">
        <p role="status" className="mr-auto min-h-13 w-full py-1.5 text-sm text-pretty text-muted-foreground @xl:min-h-0 @xl:w-auto">
          {typeof gray === "number" ? `It turns gray around ${Math.round(gray)}%.` : bent ? "It goes around the gray. The thin strip is the straight way." : "It keeps its color all the way."}
        </p>
        <button
          type="button"
          aria-disabled={typeof gray !== "number" && !bent}
          className={button}
          onClick={() => {
            if (typeof gray === "number") set(beads.map((bead, i) => (typeof grays[i] === "number" ? { ...bead, around: true } : bead)));
            else if (bent) set(beads.map((bead) => ({ ...bead, around: undefined })));
          }}
        >
          {typeof gray === "number" || !bent ? "Go around it" : "Go straight"}
        </button>
        <button
          type="button"
          aria-disabled={beads.length >= max}
          className={button}
          onClick={() => {
            const gaps = beads.slice(1).map((bead, i) => bead.at - beads[i].at);
            const i = gaps.indexOf(Math.max(...gaps));
            add((beads[i].at + beads[i + 1].at) / 2);
          }}
        >
          <PlusIcon size={16} />
          Add a color
        </button>
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-5 @lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <div
          ref={map}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            const held = (event.target as Element).closest<HTMLElement>("[data-grip]");
            const id = held ? +held.dataset.of! : now.id;
            grip.current = { kind: held?.dataset.grip === "way" ? "way" : "bead", id, l: toLab(beads.find((bead) => bead.id === id)!.color)[0] };
            if (held?.dataset.grip === "bead") setChosen(+held.dataset.of!);
            else moveOnMap(event);
          }}
          onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && moveOnMap(event)}
          onPointerUp={() => (grip.current = null)}
          className="group/map relative mx-auto aspect-square w-full max-w-72 cursor-crosshair touch-none select-none"
        >
          <canvas ref={board} aria-hidden className="absolute inset-0 size-full" />
          <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full overflow-visible fill-none">
            <circle cx={onMap([0, 0, 0])[0]} cy={onMap([0, 0, 0])[1]} r={(GRAY / HALF) * 50} strokeWidth={0.6} strokeDasharray="1.6 1.6" className={typeof gray === "number" ? "stroke-foreground" : "stroke-foreground/40"} />
            {[["stroke-black/35", 1.9], ["stroke-white", 0.9]].map(([line, width]) => (
              <path
                key={line}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={width}
                className={String(line)}
                d={live
                  .map((bead, i) => {
                    if (!i) return `M${onMap(toLab(bead.color)).join(" ")}`;
                    const { turn, b } = way(live[i - 1], bead);
                    return `Q${onMap(turn).join(" ")} ${onMap(b).join(" ")}`;
                  })
                  .join("")}
              />
            ))}
          </svg>
          <span className="sr-only">
            {(["Hue", "Color strength"] as const).map((what) => {
              const [chroma, hue] = [Math.hypot(color[1], color[2]), ((Math.atan2(color[2], color[1]) * 180) / Math.PI + 360) % 360];
              const most = edge(color[0], (hue * Math.PI) / 180) || 0.001;
              const to = (c: number, h: number) => change(now.id, { color: toHex(fit([color[0], c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)])) });
              return what === "Hue" ? (
                <input key={what} type="range" aria-label={what} aria-valuetext={`${Math.round(hue)} degrees, ${nameOf(color)}`} min={0} max={359} value={Math.round(hue) % 360} onChange={(event) => to(Math.max(chroma, 0.02), +event.target.value)} />
              ) : (
                <input key={what} type="range" aria-label={what} aria-valuetext={`${Math.round((chroma / most) * 100)}%`} min={0} max={100} value={Math.round((chroma / most) * 100)} onChange={(event) => to((+event.target.value / 100) * most, hue)} />
              );
            })}
          </span>
          {live.slice(0, -1).map((bead, i) => {
            const { a, b, off, on } = way(bead, live[i + 1]);
            // Too close together to get hold of.
            if (Math.hypot(a[1] - b[1], a[2] - b[2]) < 0.1 && !bead.around) return null;
            return (
              <button
                key={`way${bead.id}`}
                type="button"
                data-grip="way"
                data-of={bead.id}
                aria-label={`The way from ${nameOf(a)} to ${nameOf(b)}. Bend it with the arrow keys.`}
                onKeyDown={(event) => {
                  const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
                  if (!by) return;
                  event.preventDefault();
                  change(bead.id, { around: [off[0] + by[0] * 0.01, off[1] + by[1] * 0.01] });
                }}
                className="absolute size-3.5 -translate-1/2 cursor-move rounded-full border border-black/40 bg-white outline-none after:absolute after:-inset-3 focus-visible:ring-4 focus-visible:ring-ring"
                style={sits(on(0.5))}
              />
            );
          })}
          {beads.map((bead) => (
            <span key={bead.id} aria-hidden data-grip="bead" data-of={bead.id} className={cn(ball, "size-6 -translate-1/2 cursor-grab after:absolute after:-inset-2.5 active:cursor-grabbing", bead === now && "z-10 size-7.5 group-has-[input:focus-visible]/map:ring-4 group-has-[input:focus-visible]/map:ring-ring", loose === bead.id && "opacity-40")} style={{ background: bead.color, ...sits(toLab(bead.color)) }} />
          ))}
        </div>

        <div className="flex flex-col justify-center gap-4 px-1 pb-1">
          <div className="flex items-end gap-2">
            <label className="min-w-0 flex-1 text-sm font-medium">
              Stop {place + 1}
              <input
                value={typed ?? now.color}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={wrong || undefined}
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  const text = event.target.value.trim();
                  setTyped(text);
                  if (HEX.test(text)) change(now.id, { color: toHex(toLab(text)) });
                }}
                onBlur={() => setTyped(null)}
                className={cn("mt-1.5 block h-11 w-full rounded-xl border bg-transparent px-3 font-mono text-base font-normal aria-invalid:border-destructive md:text-sm", focus)}
              />
            </label>
            {canPick && (
              <button
                type="button"
                aria-label="Pick from the screen"
                onClick={async () => {
                  const Dropper = (window as unknown as { EyeDropper: new () => { open(): Promise<{ sRGBHex: string }> } }).EyeDropper;
                  const picked = await new Dropper().open().catch(() => null);
                  if (picked) change(now.id, { color: toHex(toLab(picked.sRGBHex)) });
                }}
                className={cn("grid size-11 shrink-0 place-items-center rounded-xl border hover:bg-accent", focus)}
              >
                <EyeDropperIcon size={18} />
              </button>
            )}
            <button type="button" aria-label={`Remove stop ${place + 1}`} aria-disabled={beads.length < 3} onClick={() => remove(now)} className={cn("grid size-11 shrink-0 place-items-center rounded-xl border hover:bg-accent aria-disabled:pointer-events-none aria-disabled:opacity-40", focus)}>
              <TrashIcon size={18} />
            </button>
          </div>
          <label className="text-sm font-medium">
            Lightness
            <input
              type="range"
              min={5}
              max={98}
              value={Math.round(color[0] * 100)}
              onChange={(event) => change(now.id, { color: toHex(fit([+event.target.value / 100, color[1], color[2]])) })}
              className={cn(range, "mt-2")}
              style={{ background: `linear-gradient(to right, ${Array.from({ length: 11 }, (_, i) => toHex(fit([0.05 + i * 0.093, color[1], color[2]]))).join(", ")})` }}
            />
          </label>
          <label className="text-sm font-medium">
            Softness
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(soft * 100)}
              onChange={(event) => set(beads, +event.target.value / 100)}
              className={cn(range, "mt-2 [&::-webkit-slider-thumb]:bg-foreground [&::-moz-range-thumb]:bg-foreground")}
              style={{ background: "color-mix(in oklab, var(--foreground) 12%, transparent)" }}
            />
          </label>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(`background: ${css};`);
              setCopied(true);
            }}
            className={cn("mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90", focus)}
          >
            {copied ? <CheckIcon size={18} /> : <Copy2Icon size={18} />}
            <span aria-live="polite">{copied ? "Copied" : "Copy CSS"}</span>
          </button>
        </div>
      </div>
      <p id={`${id}help`} hidden>
        Arrow keys move a stop. Delete takes it off.
      </p>
    </div>
  );
}
