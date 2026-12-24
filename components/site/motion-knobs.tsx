"use client";

import * as React from "react";
import { AnimationObjIcon, CursorDefaultIcon } from "@healing-icons/react";

import { againstOf, CHANNELS, driveFrom, EASINGS, isMotion, leanFrom, moved, oppose, originOf, PACES, paceNear, restOf, secondsOf, spanOf, speedFor, startSwing, steer, swingFrom, waysOf, type Against, type Drive, type Easing, type Follow, type Lean, type Swing } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { inside, Line, mark, Menu, percent, Pills, round, Slider, Typed } from "./knob-parts";

/** The small mark at the end of a setting that can move. Without it the numbers next to it would not line up. */
export function MotionButton({ name, pointer, on, onClick }: { name: string; pointer?: boolean; on: boolean; onClick: () => void }) {
  const Icon = pointer ? CursorDefaultIcon : AnimationObjIcon;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={pointer ? `Let ${name} follow the pointer` : `Set ${name} in motion`}
      title={on ? `Hold ${name} still` : pointer ? `Let ${name} follow the pointer` : `Set ${name} in motion`}
      onClick={onClick}
      className={cn(mark, "-mr-1.5 ml-0.5")}
    >
      <Icon size={15} />
    </button>
  );
}
export const EMPTY = <span aria-hidden className="-mr-1.5 ml-0.5 size-7 shrink-0" />;

const Panel = ({ children }: { children: React.ReactNode }) => <div className="mt-1 mb-3 border-l pl-3 text-label transition-[opacity,translate] duration-150 motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">{children}</div>;

type Run = Swing | Lean | Drive;
interface DialProps {
  name: string;
  track: { prop: string; min: number; max: number; step: number };
  value: number | Run | null;
  home: number | Run | null;
  /** Where it stands once it stops, for one that starts out in motion. */
  rest?: number;
  /** How to say a number. */
  say?: (value: number) => string;
  /** The number can be typed too, and this comes after it. */
  unit?: string;
  back?: React.ReactNode;
  /** Whether it can be set in motion. Left out where nothing can. */
  moves?: boolean;
  /** The other layers it can go by, each with its number and its name. */
  sources?: [string, string][];
  onChange: (value: number | Run) => void;
}

/** A number: one handle on the track, or two for a number that goes from one to another. */
export function Dial({ name, track, value, home, rest, say = String, unit, back, moves, sources = [], onChange }: DialProps) {
  /** What it was before the last press of the mark, so that a second press puts it back. In another unit it was something else. */
  const last = React.useRef<{ number: number; motion?: Run; unit?: string } | null>(null);
  const known = () => (last.current?.unit === unit ? last.current : null);
  const motion = isMotion(value) ? (value as Run) : null;
  const reads = sources.length > 0;
  const press = () => {
    if (motion) {
      const number = known()?.number ?? (typeof home === "number" ? home : (rest ?? restOf(motion, track)));
      last.current = { number, motion, unit };
      onChange(number);
    } else if (typeof value === "number") {
      const again = known()?.number === value ? known()?.motion : undefined;
      last.current = { number: value, unit };
      const swing = startSwing(track, value);
      onChange(again ?? (moves ? swing : driveFrom(swing, sources[0][0])));
    }
  };
  const aside = moves || reads ? <MotionButton name={name} on={Boolean(motion)} onClick={press} /> : moves === false ? EMPTY : undefined;

  if (!motion) return <Slider name={name} min={track.min} max={track.max} step={track.step} value={value as number | null} home={typeof home === "number" ? home : null} shown={value === null ? "playing" : say(value as number)} typed={unit && <span className="flex items-center gap-1.5 text-muted-foreground"><Typed name={name} value={value as number} onChange={(n) => onChange(Math.max(track.min, n))} />{unit}</span>} back={back} aside={aside} onChange={onChange} />;
  const ways = { ...(moves && { "auto-animate": "By itself", mouse: "With the pointer" }), ...(reads && { map: "With a layer" }) } as Record<Run["type"], string>;
  return (
    <div>
      <Ends name={name} step={track.step} span={spanOf(track)} from={motion.outputMin} to={motion.outputMax} say={say} unit={unit} back={back} aside={aside} onChange={(outputMin, outputMax) => onChange({ ...motion, outputMin, outputMax })} />
      <Panel>
        {Object.keys(ways).length > 1 && <Pills name={`What moves ${name}`} value={motion.type} options={ways} onChange={(type) => onChange(type === "map" ? driveFrom(motion, sources[0][0]) : type === "mouse" ? leanFrom(motion) : swingFrom(motion))} />}
        {motion.type === "auto-animate" ? <Pace motion={motion} onChange={onChange} /> : motion.type === "mouse" ? <Pull motion={motion} rest={say(motion.outputMin)} onChange={onChange} /> : <Read motion={motion} sources={sources} say={say} onChange={onChange} />}
      </Panel>
    </div>
  );
}

/** How a number that moves by itself does it. */
function Pace({ motion, onChange }: { motion: Swing; onChange: (motion: Swing) => void }) {
  const id = React.useId();
  const seconds = secondsOf(motion);
  return (
    <>
      <div className="mt-2">
        <Slider name="Duration" min={0} max={PACES.length - 1} step={1} value={paceNear(seconds)} shown={`${seconds} s`} onChange={(i) => onChange(moved(motion, { speed: speedFor(PACES[i]) }))} />
      </div>
      <Pills name="At the end of it" value={motion.mode} options={{ "ping-pong": "Back and forth", loop: "Start over" }} onChange={(mode) => onChange(moved(motion, { mode, easing: mode === "loop" ? "linear" : undefined }))} />
      <div className="mt-2 flex items-center">
        <label htmlFor={id} className="mr-auto">Easing</label>
        <Menu id={id} className="w-32" value={motion.easing ?? "sine"} onChange={(easing) => onChange(moved(motion, { easing: easing as Easing }))}>
          {Object.entries(EASINGS).map(([easing, text]) => <option key={easing} value={easing}>{text}</option>)}
        </Menu>
      </div>
    </>
  );
}

/** Where it is while there is nothing to follow, as on a phone nobody has touched yet. */
const Wait = ({ children }: { children: React.ReactNode }) => <p className="mb-2 text-muted-foreground">On your page it waits {children} for a pointer. The preview walks one around until you bring yours.</p>;

/** How a number follows the pointer. */
function Pull({ motion, rest, onChange }: { motion: Lean; rest: string; onChange: (motion: Lean) => void }) {
  return (
    <>
      <div className="mt-2"><Wait>at {rest}</Wait></div>
      <div className="mt-2"><Pills name="Which way the pointer goes" value={motion.axis} options={{ x: "Left to right", y: "Top to bottom" }} onChange={(axis) => onChange(moved(motion, { axis }))} /></div>
      <Lag motion={motion} onChange={onChange} />
      <Bend motion={motion} onChange={onChange} />
    </>
  );
}

/** Whether it stays near the first number for longer, or is soon at the second. */
function Bend<M extends Lean | Drive>({ motion, onChange }: { motion: M; onChange: (motion: M) => void }) {
  const { curve = 0 } = motion;
  return <div className="mt-1"><Slider name="Curve" min={-1} max={1} step={0.05} value={curve} home={0} shown={!curve ? "even" : curve < 0 ? `${percent(-curve)} later` : `${percent(curve)} sooner`} onChange={(next) => onChange(moved<Lean | Drive>(motion, { curve: next }) as M)} /></div>;
}

/** What the first number stands for in what is read, and what the second does. */
const SIDES = { luminance: ["dark", "light"], luminanceInverted: ["light", "dark"], alpha: ["empty", "filled"], alphaInverted: ["filled", "empty"] };
/** How a number goes by another layer, one spot of the picture at a time. */
function Read({ motion, sources, say, onChange }: { motion: Drive; sources: [string, string][]; say: (value: number) => string; onChange: (motion: Drive) => void }) {
  const id = React.useId();
  const [first, second] = SIDES[motion.channel];
  return (
    <>
      <div className="mt-2 flex items-center gap-3">
        <label htmlFor={id} className="mr-auto shrink-0">Goes by</label>
        <Menu id={id} className="w-44 min-w-0" value={motion.source} onChange={(source) => onChange({ ...motion, source })}>
          {sources.map(([at, title]) => <option key={at} value={at}>{title}</option>)}
        </Menu>
      </div>
      <div className="mt-2"><Pills name="What it reads there" value={motion.channel} options={CHANNELS} onChange={(channel) => onChange({ ...motion, channel })} /></div>
      <p className="mt-2 mb-3 text-pretty text-muted-foreground">{say(motion.outputMin)} where that layer is {first}, {say(motion.outputMax)} where it is {second}. Hide the layer if you only want it for this.</p>
      <Ends name="Reads from" step={0.01} span={[0, 1]} from={motion.inputMin} to={motion.inputMax} say={percent} onChange={(low, high) => onChange({ ...motion, ...(low === motion.inputMin ? { inputMax: Math.max(high, round(low + 0.01)) } : { inputMin: Math.min(low, round(high - 0.01)) }) })} />
      <Bend motion={motion} onChange={onChange} />
    </>
  );
}

function Lag<M extends Lean | Follow>({ motion, onChange }: { motion: M; onChange: (motion: M) => void }) {
  const { smoothing = 0, momentum = 0 } = motion;
  const put = (change: { smoothing?: number; momentum?: number }) => onChange(moved<Lean | Follow>(motion, change) as M);
  return (
    <div className="mt-2 space-y-1">
      <Slider name="Smoothing" min={0} max={1} step={0.01} value={smoothing} shown={percent(smoothing)} onChange={(next) => put({ smoothing: next })} />
      <Slider name="Momentum" min={0} max={1} step={0.01} value={momentum} shown={percent(momentum)} onChange={(next) => put({ momentum: next })} />
    </div>
  );
}

const AGAINST: Record<Against, string> = { none: "The same way", x: "Mirrored sideways", y: "Mirrored up and down", xy: "The other way" };
/** How a place follows the pointer. The point on the pad is where it starts from. */
export function Trail({ motion, onChange }: { motion: Follow; onChange: (motion: Follow) => void }) {
  const id = React.useId();
  const { reach = 1 } = motion;
  const ways = waysOf(motion);
  return (
    <Panel>
      <Wait>here</Wait>
      <Pills name="Which way it goes" value={ways} options={{ both: "Anywhere", x: "Sideways", y: "Up and down" }} onChange={(ways) => onChange(steer(motion, ways, originOf(motion)))} />
      <div className="mt-2 flex items-center gap-3">
        <label htmlFor={id} className="mr-auto shrink-0">Goes</label>
        <Menu id={id} className="w-44 min-w-0" value={againstOf(motion)} onChange={(against) => onChange(oppose(motion, against as Against))}>
          {Object.entries(AGAINST).map(([against, text]) => <option key={against} value={against}>{text}</option>)}
        </Menu>
      </div>
      <div className="mt-2"><Slider name="Reach" min={0} max={2} step={0.05} value={reach} home={1} shown={percent(reach)} onChange={(next) => onChange(moved(motion, { reach: next }))} /></div>
      <Lag motion={motion} onChange={onChange} />
    </Panel>
  );
}

interface EndsProps {
  name: string;
  step: number;
  span: [number, number];
  from: number;
  to: number;
  say: (value: number) => string;
  /** Said once, after both numbers. */
  unit?: string;
  back?: React.ReactNode;
  aside?: React.ReactNode;
  onChange: (from: number, to: number) => void;
}

/** Two handles on one track, from the hollow one to the full one. They may pass each other: then it goes the other way around. */
function Ends({ name, step, span: [low, high], from, to, say, unit, back, aside, onChange }: EndsProps) {
  const id = React.useId();
  const bar = React.useRef<HTMLDivElement>(null);
  const held = React.useRef<{ end: "from" | "to"; x: number; moved: boolean } | null>(null);
  const share = (n: number) => (n - low) / (high - low);
  const where = (event: React.PointerEvent) => {
    const box = bar.current!.getBoundingClientRect();
    return low + inside((event.clientX - box.left - 9) / (box.width - 18)) * (high - low);
  };
  const put = (end: "from" | "to", n: number) => (end === "from" ? onChange(round(n, step), to) : onChange(from, round(n, step)));
  const [a, b] = [share(from), share(to)].sort((x, y) => x - y).map((n) => `${n * 100}%`);
  return (
    <div role="group" aria-labelledby={id}>
      <Line id={id} name={name} back={back} shown={unit ? `${from} to ${to} ${unit}` : `${say(from)} to ${say(to)}`} aside={aside} />
      <div
        ref={bar}
        className="relative h-11 cursor-pointer touch-pan-y"
        onPointerDown={(event) => {
          if (event.button) return;
          const n = where(event);
          const [near, far] = [Math.abs(n - from), Math.abs(n - to)];
          // Both in one place: the side that was pressed says which one to take.
          const end = near === far ? (n < from ? "from" : "to") : near < far ? "from" : "to";
          held.current = { end, x: event.clientX, moved: false };
          event.currentTarget.setPointerCapture(event.pointerId);
          // A finger may be on its way down the page. It takes the handle along once it goes sideways.
          if (event.pointerType !== "mouse") return;
          event.preventDefault();
          event.currentTarget.querySelector<HTMLElement>(`[data-end=${end}]`)?.focus({ preventScroll: true });
          put(end, n);
        }}
        onPointerMove={(event) => {
          if (!held.current) return;
          held.current.moved ||= Math.abs(event.clientX - held.current.x) > 3;
          if (held.current.moved) put(held.current.end, where(event));
        }}
        onPointerUp={(event) => {
          if (held.current && !held.current.moved && event.pointerType !== "mouse") put(held.current.end, where(event));
          held.current = null;
        }}
        onPointerCancel={() => (held.current = null)}
      >
        {([["from", from], ["to", to]] as const).map(([end, n]) => (
          <input
            key={end}
            data-end={end}
            type="range"
            min={low}
            max={high}
            step={step}
            value={n}
            aria-label={`${name}, ${end}`}
            aria-valuetext={say(n)}
            onChange={(event) => put(end, Number(event.target.value))}
            className={end === "from" ? "knob knob-hollow pointer-events-none absolute inset-0" : "knob pointer-events-none absolute inset-0"}
            style={{ "--line": end === "from" ? `linear-gradient(to right, var(--input) ${a}, var(--foreground) ${a} ${b}, var(--input) ${b})` : "none" } as React.CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}
