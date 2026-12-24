"use client";

import * as React from "react";
import { ArrowRotateClockwiseIcon } from "@healing-icons/react";

import { placeOf, type Control, type Point, type Value } from "@/lib/controls";
import { angleOf, around, catchOn, into, middle, outOf, plus, spin, stopsOf, type Lie, type Stop } from "@/lib/layer-box";
import { isMotion, steer, waysOf, type Follow } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { percent, round } from "./knob-parts";
import { nameOf } from "./knobs";
import type { Post } from "./stage";
import type { Tuning } from "./tune";

/**
 * What somebody can take hold of. `thing` is what the shader draws, moved by the points of its own. `sheet` is the whole layer it is drawn on,
 * with four corners to scale it by and a handle to turn it. A shader without points of its own is moved by its sheet.
 */
type Part = "thing" | "sheet" | "turn" | "pinch" | `corner ${number}` | `point ${string}`;
/** Where the fingers are: the middle between them, and how the second one lies from the first. */
interface Hand {
  at: Point;
  arm: Point | null;
}
interface Grab {
  part: Part;
  /** Names the step to undo. All of one drag is one step. */
  what: string;
  from: Hand;
  /** How everything lay when it was taken. */
  lie: Lie;
  spots: Record<string, Point>;
  moved: boolean;
}

const CORNERS: Point[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
/** The middle of each side, the top one first. */
const SIDES: Point[] = [{ x: 0.5, y: 0 }, { x: 0.5, y: 1 }, { x: 1, y: 0.5 }, { x: 0, y: 0.5 }];
const CURSORS = ["ew-resize", "nwse-resize", "ns-resize", "nesw-resize"];
/** Points that belong together are joined by a line. */
const PATHS = [["start", "end"], ["startPosition", "endPosition"], ["pointA", "pointB"], ["from", "to"], ["topLeft", "topRight", "bottomRight", "bottomLeft", "topLeft"]];
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const within = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const fine = (n: number) => round(n, 0.001);
const say = ({ x, y }: Point) => `${percent(x)}, ${percent(y)}`;
/** The hand of one or two fingers. */
function handOf([one, two]: Point[]): Hand {
  return two ? { at: { x: (one.x + two.x) / 2, y: (one.y + two.y) / 2 }, arm: plus(two, one, -1) } : { at: one, arm: null };
}
let drags = 0;

interface LayerBoxProps {
  /** Which shader it is. */
  id: string;
  title: string;
  tuning: Tuning;
  /** Whether it can be taken hold of. If not, it only shows where the setting is that somebody holds in the panel. */
  on: boolean;
  /** The setting that is held in the panel. */
  held: string | null;
  /** Speaks to what runs in the frame. */
  send: Post;
  /** Somebody takes hold of the layer itself, not of what its shader draws. */
  onLift: () => void;
  /** Takes back the last step. */
  onUndo: () => void;
  onClose: () => void;
}

/** The open layer of a mix, right on the picture: drag it, scale it by a corner, turn it, or drag the points its shader has. */
export function LayerBox({ id, title, tuning, on, held, send, onLift, onUndo, onClose }: LayerBoxProps) {
  const frame = React.useRef<HTMLDivElement>(null);
  const fingers = React.useRef(new Map<number, Point>());
  const grab = React.useRef<Grab | null>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0, inset: 0 });
  const [busy, setBusy] = React.useState<{ part: Part; cursor?: string; x?: number | null; y?: number | null } | null>(null);
  /** The point that was pressed last. The arrow keys move it. */
  const [picked, pick] = React.useState<string | null>(null);

  React.useEffect(() => {
    const node = frame.current!;
    const watch = new ResizeObserver(() => {
      const { left, right, width, height } = node.getBoundingClientRect();
      // Where the frame reaches the edge of the screen, the handles stay a little inside.
      setSize({ width, height, inset: left < 12 || right > innerWidth - 12 ? 18 : 0 });
    });
    watch.observe(node);
    // To the browser a quick drag is a swipe that goes on by itself, and it would spend the next tap on stopping that.
    const ours = (event: TouchEvent) => event.preventDefault();
    node.addEventListener("touchmove", ours, { passive: false });
    return () => {
      watch.disconnect();
      node.removeEventListener("touchmove", ours);
    };
  }, []);

  const { values, shown } = tuning;
  const lie: Lie = { place: values.place as Point, grow: values.grow as number, turn: values.turn as number };
  const points = shown.filter((c): c is Extract<Control, { type: "point" }> => c.type === "point" && c.prop !== "place");
  const spots = Object.fromEntries(points.map(({ prop }) => [prop, placeOf(values[prop])]));
  const inner: Part = points.length ? "thing" : "sheet";
  const { width, height, inset } = size;

  /** Puts a point of the shader somewhere else. One that follows the pointer only gets another place to start from. */
  const placed = (prop: string, to: Point): Value => {
    const next = { x: fine(within(to.x, -1, 2)), y: fine(within(to.y, -1, 2)) };
    const now = values[prop];
    return isMotion(now) ? steer(now as Follow, waysOf(now as Follow), next) : next;
  };
  /** The sheet never leaves the frame altogether. */
  const kept = (at: Point, grow: number): Point => {
    const far = 0.46 + grow / 2;
    return { x: fine(within(at.x / width, 0.5 - far, 0.5 + far)), y: fine(within(at.y / height, 0.5 - far, 0.5 + far)) };
  };

  /** Moves a part by so many pixels from where it was taken. Returns the lines it has come to rest on. */
  const shift = (part: Part, by: Point, from: Pick<Grab, "lie" | "spots">, reach: number, what?: string) => {
    if (part === "sheet") {
      const stops = stopsOf(from.lie, size);
      const to = plus(middle(from.lie, size), by);
      const [x, y] = [catchOn(to.x, stops.x, reach), catchOn(to.y, stops.y, reach)];
      tuning.set({ place: kept({ x: x.to, y: y.to }, from.lie.grow) }, what);
      return { x: x.line, y: y.line };
    }
    const taken = part === "thing" ? points.map(({ prop }) => prop) : [part.slice(6)];
    const others = points.flatMap(({ prop }) => (taken.includes(prop) ? [] : [outOf(from.lie, size, from.spots[prop])]));
    const start = outOf(from.lie, size, from.spots[taken[0]]);
    const line = (n: number): Stop => [n, n];
    const x = catchOn(start.x + by.x, [0, width / 2, width, ...others.map((p) => p.x)].map(line), reach);
    const y = catchOn(start.y + by.y, [0, height / 2, height, ...others.map((p) => p.y)].map(line), reach);
    const real = { x: x.to - start.x, y: y.to - start.y };
    tuning.set(Object.fromEntries(taken.map((prop) => [prop, placed(prop, into(from.lie, size, plus(outOf(from.lie, size, from.spots[prop]), real)))])), what);
    return { x: x.line, y: y.line };
  };

  const spotOf = (event: React.PointerEvent): Point => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };
  /** The shaders go on following the pointer, although it is up here. */
  const pass = (at: Point, press?: boolean) => width > 0 && send({ kit: "point", x: at.x / width, y: at.y / height, press });
  const take = (part: Part, before: Grab | null) => {
    grab.current = { part, what: before?.what ?? `drag ${++drags}`, from: handOf([...fingers.current.values()]), lie, spots, moved: before?.moved ?? false };
  };

  const press = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = (event.target as Element).closest<HTMLElement>("[data-part]");
    if (event.button || !target || fingers.current.size > 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, spotOf(event));
    const part = (fingers.current.size > 1 ? "pinch" : target.dataset.part) as Part;
    take(part, grab.current);
    if (part !== "thing" && !part.startsWith("point ")) onLift();
    pick(part.startsWith("point ") ? part.slice(6) : null);
    if (part !== inner) setBusy({ part, cursor: getComputedStyle(target).cursor });
  };

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const spot = spotOf(event);
    const mouse = event.pointerType === "mouse";
    if (mouse) pass(spot);
    const now = grab.current;
    if (!now || !fingers.current.has(event.pointerId)) return;
    fingers.current.set(event.pointerId, spot);
    const { part, lie, from, what } = now;
    const hand = handOf([...fingers.current.values()]);
    const by = plus(hand.at, from.at, -1);
    if (!now.moved) {
      // A press with a shaky hand is still a press.
      if (part === inner && Math.hypot(by.x, by.y) < (mouse ? 3 : 8)) return;
      now.moved = true;
      if (part === inner) now.from = hand;
    }
    const reach = mouse ? 6 : 10;
    const { cursor } = busy ?? {};

    if (part === "pinch" && hand.arm && from.arm) {
      const spread = Math.hypot(hand.arm.x, hand.arm.y) / Math.hypot(from.arm.x, from.arm.y);
      const grow = round(within(near(lie.grow * spread, [1], 0.04), 0.05, 3));
      const turn = around(Math.round(near(lie.turn - angleOf(hand.arm) + angleOf(from.arm), QUARTERS, 5)));
      // What was between the fingers stays between them.
      const to = plus(hand.at, spin(plus(middle(lie, size), from.at, -1), turn - lie.turn), grow / lie.grow);
      const [x, y] = [catchOn(to.x, [[width / 2, width / 2]], reach), catchOn(to.y, [[height / 2, height / 2]], reach)];
      tuning.set({ grow, turn, place: kept({ x: x.to, y: y.to }, grow) }, what);
      return setBusy({ part, x: x.line, y: y.line });
    }
    if (part.startsWith("corner")) {
      const arm = plus(outOf(lie, size, CORNERS[Number(part.slice(7))]), middle(lie, size), -1);
      const long = Math.hypot(arm.x, arm.y);
      const grow = lie.grow * (1 + (by.x * arm.x + by.y * arm.y) / long ** 2);
      tuning.set({ grow: round(within(near(grow, [1], (reach * lie.grow) / long), 0.05, 3)) }, what);
      return;
    }
    if (part === "turn") {
      const pivot = middle(lie, size);
      const turn = lie.turn - angleOf(plus(hand.at, pivot, -1)) + angleOf(plus(from.at, pivot, -1));
      tuning.set({ turn: around(event.shiftKey ? round(turn, 15) : Math.round(near(turn, EIGHTHS, 3))) }, what);
      return;
    }
    const straight = event.shiftKey ? (Math.abs(by.x) > Math.abs(by.y) ? { x: by.x, y: 0 } : { x: 0, y: by.y }) : by;
    setBusy({ part, cursor, ...shift(part, straight, now, reach, what) });
  };

  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    const now = grab.current;
    if (!fingers.current.delete(event.pointerId) || !now) return;
    if (fingers.current.size) return take(inner, now);
    grab.current = null;
    setBusy(null);
    if (!now.moved && now.part === inner && event.type === "pointerup") pass(spotOf(event), true);
  };

  const type = (event: React.KeyboardEvent) => {
    const step = ARROWS[event.key];
    if (event.key === "Escape") {
      event.preventDefault();
      if (!grab.current?.moved) return onClose();
      grab.current = null;
      fingers.current.clear();
      setBusy(null);
      onUndo();
    } else if (step && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      const by = event.shiftKey ? 0.1 : 0.01;
      const part: Part = picked && picked in spots ? `point ${picked}` : inner;
      shift(part, { x: step[0] * by * width, y: step[1] * by * height }, { lie, spots }, 0);
      setBusy({ part });
    }
  };

  /** In pixels, and never where nobody can reach it. */
  const reachable = (at: Point): Point => ({ x: within(at.x, inset, width - inset), y: within(at.y, inset, height - inset) });
  const center = middle(lie, size);
  const away = (at: Point) => Math.hypot(at.x - center.x, at.y - center.y);
  const small = Math.min(width, height) * lie.grow < 56;
  const corners = CORNERS.map((corner) => {
    const arm = plus(outOf(lie, size, corner), center, -1);
    const long = Math.hypot(arm.x, arm.y);
    // The corners of a tiny layer stand off it, or they would lie on top of each other.
    return { at: reachable(plus(center, arm, small ? (long + 22) / long : 1)), cursor: CURSORS[((Math.round(angleOf(arm) / 45) % 4) + 4) % 4] };
  });
  const handles = SIDES.map((side) => {
    const arm = plus(outOf(lie, size, side), center, -1);
    const long = Math.hypot(arm.x, arm.y);
    return reachable(plus(center, arm, (long + 26) / long));
  });
  const handle = handles.find((at) => away(at) > 56) ?? handles[0];
  const path = PATHS.find((path) => path.every((prop) => prop in spots));
  const sheet = { x: 1 - (width * lie.grow) / 2, y: 1 - (height * lie.grow) / 2, width: Math.max(0, width * lie.grow - 2), height: Math.max(0, height * lie.grow - 2), fill: "none" };

  const point = (busy?.part.startsWith("point ") && busy.part.slice(6)) || (held && held in spots ? held : null);
  const about = busy?.part ?? (on ? null : (`point ${held}` as Part));
  const text =
    about === "sheet" ? `Center ${say(lie.place)}`
    : about === "turn" ? `Rotation ${lie.turn}°`
    : about === "pinch" ? `Size ${percent(lie.grow)}, ${lie.turn}°`
    : about?.startsWith("corner") ? `Size ${percent(lie.grow)}`
    : about === "thing" ? `${nameOf(points[0])} ${say(spots[points[0].prop])}`
    : point ? `${nameOf(points.find(({ prop }) => prop === point)!)} ${say(spots[point])}`
    : title;
  const lit = busy || held;
  /** Where a shader blends colors from point to point, a point shows which color it is. */
  const inkOf = (prop: string) => {
    if (/^position[A-Z]$/.test(prop)) return String(values[prop.replace("position", "color")]);
    if (id !== "linear-gradient") return;
    const [end, name] = prop === "start" ? [0, "colorA"] : [-1, "colorB"];
    return (values.stops as { color: string }[] | null)?.at(end)?.color ?? String(values[name]);
  };

  return (
    <div
      ref={frame}
      role={on ? "application" : undefined}
      aria-hidden={!on || undefined}
      aria-label={on ? `${title} on the picture. Arrow keys move it, Escape leaves` : undefined}
      tabIndex={on ? 0 : undefined}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={type}
      onBlur={() => !grab.current && setBusy(null)}
      style={{ cursor: busy?.cursor }}
      className={cn("group/box absolute inset-0 z-10 rounded-[3px] outline-offset-4 outline-ring select-none focus-visible:outline-2 max-lg:rounded-none max-lg:-outline-offset-2", on ? "touch-none" : "pointer-events-none")}
    >
      {on && <div data-part={inner} className={cn("absolute inset-0", busy?.cursor ? "cursor-[inherit]" : "cursor-move")} />}
      {width > 0 && (
        <div className={cn("pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover/box:opacity-100! group-focus-visible/box:opacity-100! motion-reduce:transition-none pointer-coarse:opacity-100!", on && "layer-hint", lit && "opacity-100!")}>
          <svg aria-hidden className="absolute inset-0 size-full rounded-[inherit]">
            <g transform={`translate(${center.x} ${center.y}) rotate(${-lie.turn})`}>
              <rect {...sheet} stroke="#000" strokeOpacity={0.4} strokeWidth={3.5} />
              <rect {...sheet} stroke="#fff" strokeWidth={1.5} />
              {on && <rect {...sheet} data-part="sheet" stroke="transparent" strokeWidth={18} className="pointer-events-[stroke] cursor-move" />}
            </g>
            {[
              ...(busy?.x != null ? [[{ x: busy.x, y: 0 }, { x: busy.x, y: height }]] : []),
              ...(busy?.y != null ? [[{ x: 0, y: busy.y }, { x: width, y: busy.y }]] : []),
              ...(path ? [path.map((prop) => outOf(lie, size, spots[prop]))] : []),
            ].map((line, i) => (
              <React.Fragment key={i}>
                {[{ stroke: "#000", strokeOpacity: 0.4, strokeWidth: 3 }, { stroke: "#fff", strokeWidth: 1 }].map((ink) => <polyline key={ink.stroke} points={line.map(({ x, y }) => `${x},${y}`).join(" ")} fill="none" {...ink} />)}
              </React.Fragment>
            ))}
          </svg>
          <div className="absolute bottom-3 left-1/2 flex max-w-[calc(100%-5rem)] -translate-x-1/2 items-center rounded-full bg-black/70 text-label text-white">
            <output className="truncate px-3 py-1 tabular-nums">{text}</output>
            {on && !busy && (
              <button type="button" onClick={onClose} className="pointer-events-auto relative hidden shrink-0 cursor-pointer border-l border-white/30 py-1 pr-3.5 pl-3 font-medium before:absolute before:-inset-x-1 before:-inset-y-2.5 pointer-coarse:block">Done</button>
            )}
          </div>
          {on && corners.map(({ at, cursor }, i) => (
            <span key={i} data-part={`corner ${i}`} className={cn(knob, "size-2.75 rounded-[2px] pointer-coarse:size-3.5", small && i !== 2 && "hidden")} style={{ left: at.x, top: at.y, rotate: `${-lie.turn}deg`, cursor }} />
          ))}
          {on && (
            <span data-part="turn" title="Turn it" className={cn(knob, "grid size-6.5 cursor-grab place-items-center rounded-full text-neutral-900")} style={{ left: handle.x, top: handle.y }}>
              <ArrowRotateClockwiseIcon size={14} />
            </span>
          )}
          {points.map((control) => {
            const at = reachable(outOf(lie, size, spots[control.prop]));
            const lively = point === control.prop;
            // An offset is how far something goes, not a place of its own.
            return (lively || (on && control.prop !== "offset")) && (
              <span
                key={control.prop}
                data-part={`point ${control.prop}`}
                title={nameOf(control)}
                className={cn("absolute grid size-5.5 -translate-1/2 cursor-move place-items-center rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.4),inset_0_0_0_1px_rgb(0_0_0/0.4)] transition-[scale] duration-150 before:absolute before:-inset-3 hover:scale-120 motion-reduce:transition-none", on && "pointer-events-auto", lively && "scale-130")}
                style={{ left: at.x, top: at.y, background: inkOf(control.prop) }}
              >
                {!inkOf(control.prop) && <span className="size-1 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.4)]" />}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

const knob = "pointer-events-auto absolute -translate-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.45),0_1px_4px_rgb(0_0_0/0.3)] before:absolute before:-inset-2 pointer-coarse:before:-inset-4";
const QUARTERS = [-180, -90, 0, 90, 180];
const EIGHTHS = [-180, -135, -90, -45, 0, 45, 90, 135, 180];
/** Stops at a round number when it is this close. */
const near = (n: number, stops: number[], reach: number) => stops.find((stop) => Math.abs(n - stop) <= reach) ?? n;
