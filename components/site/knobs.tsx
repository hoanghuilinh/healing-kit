"use client";

import * as React from "react";
import { PlusIcon, TrashIcon, UploadIcon } from "@healing-icons/react";

import { alphaOf, colorAt, inOrder, solid } from "@/lib/colors";
import { MOST_LIGHTS, nameOf, placed, placeOf, readColor, same, type Control, type Light, type Place, type Point, type Shape, type Stop, type Value } from "@/lib/controls";
import { isMotion, startFollow, type Drive, type Follow, type Lean, type Swing } from "@/lib/motion";
import { bare, each, FRAME, inPixels, insetOf, isInset, measured, toParts, toPixels, type Ground, type Inset, type Ruler } from "@/lib/pixels";
import { canRun, fileOf, paramsOf, shapeOf, shapesFor, trackOf } from "@/lib/shapes";
import { cn } from "@/lib/utils";

import { field, Head, inside, Menu, percent, Pill, PutBack, round, RulerButton, Slider, Typed } from "./knob-parts";
import { Dial, EMPTY, MotionButton, Trail } from "./motion-knobs";
import { useOwnFiles } from "./own-files";
import { Pictures } from "./pictures";

type Of<T extends Control["type"]> = Extract<Control, { type: T }>;
export interface KnobProps {
  control: Control;
  value: Value;
  onChange: (value: Value) => void;
  /** Says which point is under the pointer or the keyboard, so the picture can show where it is. */
  onHold?: (prop: string | null) => void;
  /** Numbers and places can be set in motion here. */
  moves?: boolean;
  /** How large the frame is, and from which edge of it this shader is placed. */
  ground?: Ground;
  /** The surface has no grain right now, so turning a ball shows nothing. */
  smooth?: boolean;
}

export function Knob(props: KnobProps) {
  const { note } = props.control;
  if (!note) return <Setting {...props} />;
  return (
    <div>
      <Setting {...props} />
      <p className="pb-2 text-label text-pretty text-muted-foreground">{note}</p>
    </div>
  );
}

function Setting(props: KnobProps) {
  const { control, value, moves, onChange } = props;
  const id = React.useId();
  const name = nameOf(control);
  const back = same(control, value) ? null : <PutBack name={name} onClick={() => onChange(control.default)} />;

  switch (control.type) {
    case "range": {
      const { unit, px } = control;
      const say = control.percent ? percent : unit ? (n: number) => `${n} ${unit}` : undefined;
      const rest = { name, moves: moves && !control.still && !control.preview, sources: control.sources };
      if (px && px !== "edge") return <Length {...props} {...rest} control={control} by={px} back={back} />;
      return <Dial {...rest} track={control} value={value as Run | null} home={control.default} say={say} back={back} onChange={onChange} />;
    }
    case "switch":
      return (
        <div className="flex min-h-11 items-center gap-1 text-label">
          <span id={id} className="mr-auto">{name}</span>
          {back}
          <button type="button" role="switch" aria-checked={Boolean(value)} aria-labelledby={id} onClick={() => onChange(!value)} className="group flex h-11 w-12 items-center justify-end rounded-full">
            <span className="flex h-6 w-10 items-center rounded-full bg-input p-0.5 transition-colors group-aria-checked:bg-primary">
              <span className="size-5 rounded-full bg-background transition-[translate] duration-150 group-aria-checked:translate-x-4" />
            </span>
          </button>
        </div>
      );
    case "text":
    case "font":
      return (
        <div className="py-1.5 text-label">
          <Head id={id} name={name} back={back} />
          <Words id={id} control={control} value={String(value)} onChange={onChange} />
        </div>
      );
    case "color":
      return (
        <div className="flex min-h-11 items-center gap-1 text-label">
          <label htmlFor={id} className="mr-auto">{name}</label>
          {back}
          <ColorField id={id} name={name} value={String(value)} onChange={onChange} />
        </div>
      );
    case "point":
      return <Pad {...props} id={id} name={name} back={back} control={control} value={value as Place} />;
    case "stops":
      return <Stops id={id} name={name} back={back} value={value as Stop[] | null} onChange={onChange} />;
    case "shape":
    case "form":
      return <Shapes {...props} id={id} name={name} back={back} control={control} value={value as Shape} />;
    case "lights":
      return <Lights {...props} id={id} name={name} back={back} control={control} value={value as Light[]} />;
    case "picture":
    case "video":
      return (
        <div className="py-1.5 text-label">
          <Head name={name} back={back} />
          <Pictures all what={control.type} value={String(value)} onPick={onChange} className="mt-1 -ml-1 flex-wrap" />
        </div>
      );
    // The Mixer, which knows the other layers, turns this into a list of them.
    case "layer":
      return null;
    default:
      return control.type === "select" && control.labels && !fits(control) ? (
        <div className="py-1.5 text-label">
          <Head id={id} name={name} back={back} />
          <Menu id={id} className="mt-1.5" value={String(value)} onChange={(next) => onChange(control.options.find((option) => String(option) === next)!)}>
            {control.options.map((option, i) => <option key={option} value={option}>{control.labels![i]}</option>)}
          </Menu>
        </div>
      ) : (
        <Choices id={id} name={name} back={back} control={control} value={value} onChange={onChange} />
      );
  }
}

type Run = number | Swing | Lean | Drive;
/** A number that says how long something is: a part of the frame, or so many pixels. */
function Length({ control, by, value, ground = FRAME, back, onChange, ...rest }: Omit<KnobProps, "control"> & Pick<React.ComponentProps<typeof Dial>, "name" | "moves" | "sources" | "back"> & { control: Of<"range">; by: Ruler }) {
  const { step, default: home, whole } = control;
  const on = inPixels(value);
  const pixels = (n: number) => toPixels(by, n, ground);
  const ruler = value !== null && <RulerButton name={rest.name} on={on} onClick={() => onChange(on ? each(bare(value), (n) => round(toParts(by, n, ground), step)) : measured(each(value as Run, pixels)))} />;
  const head = <>{back}{ruler}</>;
  if (!on) return <Dial {...rest} track={control} value={value as Run | null} home={home} back={head} onChange={onChange} />;
  const now = bare(value);
  const unit = whole ? `px ${whole}` : "px";
  const [min, max] = [pixels(control.min), pixels(control.max)].sort((a, b) => a - b);
  const most = Math.max(max, ...(typeof now === "number" ? [now] : [now.outputMin, now.outputMax]));
  return <Dial {...rest} track={{ prop: control.prop, min, max: most, step: 1 }} value={now} home={typeof home === "number" ? pixels(home) : null} say={(n) => `${n} ${unit}`} unit={unit} back={head} onChange={(next) => onChange(measured(next))} />;
}

/** Few and short options lie side by side, anything longer goes into a menu. */
const fits = ({ options, labels }: Of<"select">) => options.length < 5 && labels!.join("").length + options.length * 5 < 38;

function Words({ id, control, value, onChange }: { id: string; control: Of<"text" | "font" | "color">; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = React.useState<string | null>(null);
  if (control.default.includes("\n")) return <textarea id={id} rows={2} value={value} maxLength={120} onChange={(event) => onChange(event.target.value)} className={cn(field, "mt-1.5 h-auto w-full resize-none px-3 py-2 md:h-auto")} />;
  if (control.type !== "font") return <input id={id} value={value} maxLength={80} onChange={(event) => onChange(event.target.value)} className={cn(field, "mt-1.5 w-full px-3")} />;
  // A font is fetched by name, so it is only taken once the name is complete.
  const take = () => {
    if (draft?.trim()) onChange(draft.trim());
    setDraft(null);
  };
  return (
    <>
      <input id={id} list={`${id}fonts`} value={draft ?? value} maxLength={40} onChange={(event) => (FONTS.includes(event.target.value) ? (onChange(event.target.value), setDraft(null)) : setDraft(event.target.value))} onBlur={take} onKeyDown={(event) => event.key === "Enter" && take()} className={cn(field, "mt-1.5 w-full px-3")} />
      <datalist id={`${id}fonts`}>{FONTS.map((font) => <option key={font} value={font} />)}</datalist>
      <p className="mt-1.5 text-muted-foreground">Any name from Google Fonts.</p>
    </>
  );
}
const FONTS = ["Anton", "Bricolage Grotesque", "Caveat", "DM Serif Display", "Fraunces", "Inter", "JetBrains Mono", "Playfair Display", "Space Grotesk", "Syne", "Unbounded"];

const CHECKS = "conic-gradient(#8884 25%, transparent 0 50%, #8884 0 75%, transparent 0) 0 0 / 8px 8px";

function ColorField({ id, name, value, onChange }: { id: string; name: string; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = React.useState<string | null>(null);
  return (
    <>
      <input
        id={id}
        value={draft ?? value}
        spellCheck={false}
        autoComplete="off"
        maxLength={11}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          setDraft(event.target.value);
          // Three digits are a color, and also the start of a longer one: wait for the rest.
          const color = readColor(event.target.value.trim());
          if (color && color.length > 6) onChange(color);
        }}
        onBlur={() => {
          const color = readColor((draft ?? "").trim());
          if (color) onChange(color);
          setDraft(null);
        }}
        style={{ width: `calc(${Math.max(9, value.length)}ch + 1rem)` }}
        className="h-11 rounded-lg bg-transparent px-2 text-right font-mono text-base text-muted-foreground hover:text-foreground focus:text-foreground md:h-8 md:text-label"
      />
      <span className="relative size-7 shrink-0 rounded-full outline-offset-2 outline-ring has-focus-visible:outline-2" style={{ background: CHECKS }}>
        <span className="absolute inset-0 rounded-full border border-input" style={{ background: value }} />
        <input type="color" aria-label={`${name}, picker`} value={solid(value)} onChange={(event) => onChange(event.target.value + alphaOf(value))} className="absolute -inset-2 size-11 cursor-pointer opacity-0" />
      </span>
    </>
  );
}

type Named = Omit<KnobProps, "control" | "value"> & { id: string; name: string; back: React.ReactNode };

/** What an arrow key does to a place. */
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
interface Dot {
  name: string;
  at: Point;
  /** Follows the pointer. */
  follows: boolean;
  color?: string;
}
/** The dots keep this far from the edges, so that one in a corner of the frame is still whole. */
const EDGE = 12;
const along = (n: number) => `calc(${EDGE}px + ${inside(n)} * (100% - ${EDGE * 2}px))`;
/** A small picture of the frame with the places on it. The one that was pressed last is the one that moves. */
function Board({ label, dots, on, home, onPick, onPut, onHold }: { label: string; dots: Dot[]; on: number; home?: Point; onPick?: (dot: number) => void; onPut: (to: Point, dot: number) => void; onHold?: (dot: number | null) => void }) {
  const held = React.useRef(-1);
  const { x, y } = dots[on].at;
  const move = (event: React.PointerEvent) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const catchOn = (n: number, on?: number) => (on !== undefined && Math.abs(n - on) < 0.025 ? on : Math.abs(n - 0.5) < 0.025 ? 0.5 : round(n));
    onPut({ x: catchOn(inside((event.clientX - left - EDGE) / (width - EDGE * 2)), home?.x), y: catchOn(inside((event.clientY - top - EDGE) / (height - EDGE * 2)), home?.y) }, held.current);
  };
  return (
    <div
      role="group"
      aria-labelledby={label}
      className="relative mt-1.5 h-24 cursor-crosshair touch-none overflow-hidden rounded-lg bg-secondary outline-offset-2 outline-ring has-focus-visible:outline-2"
      onPointerEnter={() => onHold?.(on)}
      onPointerLeave={() => held.current < 0 && onHold?.(null)}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
        const off = dots.map(({ at }) => Math.hypot(event.clientX - left - EDGE - inside(at.x) * (width - EDGE * 2), event.clientY - top - EDGE - inside(at.y) * (height - EDGE * 2)));
        const near = off.indexOf(Math.min(...off));
        // Among several, one has to be hit to be taken. Anywhere else the open one comes along.
        held.current = off[near] < 16 ? near : on;
        onPick?.(held.current);
        onHold?.(held.current);
        if (dots.length === 1 || off[near] >= 16) move(event);
      }}
      onPointerMove={(event) => held.current >= 0 && move(event)}
      onPointerUp={() => (held.current = -1)}
      onLostPointerCapture={(event) => {
        held.current = -1;
        if (event.pointerType !== "mouse") onHold?.(null);
      }}
      onKeyDown={(event) => {
        const step = ARROWS[event.key];
        if (!step) return;
        event.preventDefault();
        const by = event.shiftKey ? 0.1 : 0.01;
        onPut({ x: round(x + step[0] * by), y: round(y + step[1] * by) }, on);
      }}
    >
      <span aria-hidden className="absolute inset-y-0 w-px bg-input" style={{ left: along(x) }} />
      <span aria-hidden className="absolute inset-x-0 h-px bg-input" style={{ top: along(y) }} />
      {dots.map(({ at, follows, color }, i) => (
        <span key={i} aria-hidden className={cn("absolute -translate-1/2 rounded-full ring-secondary", color ? "border-3 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35)]" : cn("ring-4", follows ? "border-2 border-foreground bg-secondary" : "bg-foreground"), i === on ? "z-1 size-4.5" : "size-3.5", color && i === on && "size-6")} style={{ left: along(at.x), top: along(at.y), background: color }} />
      ))}
      {(["x", "y"] as const).map((axis) => (
        <input key={axis} type="range" min={-1} max={2} step={0.01} value={dots[on].at[axis]} aria-label={`${dots[on].name}, ${axis === "x" ? "left to right" : "top to bottom"}`} aria-valuetext={percent(dots[on].at[axis])} onChange={(event) => onPut({ x, y, [axis]: Number(event.target.value) }, on)} onFocus={() => onHold?.(on)} onBlur={() => onHold?.(null)} className="sr-only" />
      ))}
    </div>
  );
}
const FollowButton = ({ name, value, onChange }: { name: string; value: Point | Follow; onChange: (value: Point | Follow) => void }) => <MotionButton pointer name={name} on={isMotion(value)} onClick={() => onChange(isMotion(value) ? placeOf(value) : startFollow(value))} />;

function Pad({ id, name, back, control, value, moves, ground = FRAME, onChange, onHold }: Named & { control: Of<"point">; value: Place }) {
  const at = placeOf(value, ground);
  const inset = isInset(value) ? value : null;
  return (
    <div className="py-1.5 text-label">
      <div className="flex items-center gap-1">
        <span id={id} className="mr-auto">{name}</span>
        {back}
        {control.px && !isMotion(value) && <RulerButton name={name} on={Boolean(inset)} onClick={() => onChange(inset ? { x: round(at.x), y: round(at.y) } : insetOf(at, ground))} />}
        {inset ? (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            {(["x", "y"] as const).map((axis) => <Typed key={axis} name={`${name}, ${axis === "x" ? "from the side" : "from the top or bottom"}`} value={parseFloat(inset[axis])} onChange={(n) => onChange({ ...inset, [axis]: `${n}px` } satisfies Inset)} />)}
            px
          </span>
        ) : (
          <output className="text-muted-foreground tabular-nums">{percent(at.x)}, {percent(at.y)}</output>
        )}
        {moves && !control.still && (inset ? EMPTY : <FollowButton name={name} value={value as Point | Follow} onChange={onChange} />)}
      </div>
      <Board label={id} dots={[{ name, at, follows: isMotion(value) }]} on={0} home={placeOf(control.default)} onPut={(to) => onChange(placed(value, to, ground))} onHold={(dot) => onHold?.(dot === null ? null : control.prop)} />
      {inset && <p className="mt-1.5 text-pretty text-muted-foreground">{FROM[String(ground.origin)] ?? FROM.center}</p>}
      {isMotion(value) && <Trail motion={value} onChange={onChange} />}
    </div>
  );
}
const corner = (name: string) => `How far it stays from the ${name} of the frame. Pick another one under Origin.`;
const FROM: Record<string, string> = {
  "top-left": corner("top left corner"),
  "top-center": corner("top"),
  "top-right": corner("top right corner"),
  "center-left": corner("left edge"),
  center: "How far it stays from the middle of the frame. Pick a corner under Origin.",
  "center-right": corner("right edge"),
  "bottom-left": corner("bottom left corner"),
  "bottom-center": corner("bottom"),
  "bottom-right": corner("bottom right corner"),
};

/** Where another light can go. */
const SPOTS: Point[] = [0.2, 0.5, 0.8].flatMap((y) => [0.2, 0.5, 0.8].map((x) => ({ x, y })));
const small = "grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40 max-lg:size-11";

/** Lamps on one small picture of the frame. One of them is open: where it is, its color, how bright it is. */
function Lights({ id, name, back, control, value, moves, onChange, onHold }: Named & { control: Of<"lights">; value: Light[] }) {
  const [picked, pick] = React.useState(0);
  const on = Math.min(picked, value.length - 1);
  const light = value[on];
  const title = `Light ${on + 1} of ${value.length}`;
  const at = placeOf(light.position);
  const put = (change: Partial<Light>, i = on) => onChange(value.map((one, n) => (n === i ? { ...one, ...change } : one)));
  const add = () => {
    // As far from the others as it can be.
    const near = (spot: Point) => Math.min(...value.map(({ position }) => Math.hypot(placeOf(position).x - spot.x, placeOf(position).y - spot.y)));
    onChange([...value, { ...light, position: SPOTS.reduce((best, spot) => (near(spot) > near(best) ? spot : best)) }]);
    pick(value.length);
  };
  const remove = () => {
    onChange(value.filter((_, n) => n !== on));
    pick(Math.max(0, on - 1));
  };
  return (
    <div className="py-1.5 text-label">
      <div className="flex items-center gap-1">
        <span id={id} className="sr-only">{name}</span>
        <span className="mr-auto">{title}</span>
        {back}
        <output className="text-muted-foreground tabular-nums">{percent(at.x)}, {percent(at.y)}</output>
        {moves && <FollowButton name={`light ${on + 1}`} value={light.position} onChange={(position) => put({ position })} />}
      </div>
      <Board
        label={id}
        dots={value.map(({ position, color }, i) => ({ name: `Light ${i + 1}`, at: placeOf(position), follows: isMotion(position), color }))}
        on={on}
        onPick={pick}
        onPut={(to, i) => put({ position: placed(value[i].position, to) }, i)}
        onHold={(dot) => onHold?.(dot === null ? null : `${control.prop}.${dot}`)}
      />
      {isMotion(light.position) && <Trail motion={light.position} onChange={(position) => put({ position })} />}
      <div className="flex items-center gap-1">
        <button type="button" disabled={value.length >= MOST_LIGHTS} onClick={add} title="Add a light" aria-label="Add a light" className={cn(small, "-ml-2")}><PlusIcon size={16} /></button>
        <button type="button" disabled={value.length < 2} onClick={remove} title="Remove this light" aria-label="Remove this light" className={cn(small, "mr-auto")}><TrashIcon size={16} /></button>
        <label htmlFor={`${id}color`} className="sr-only">Color of light {on + 1}</label>
        <ColorField id={`${id}color`} name={`Light ${on + 1}`} value={light.color} onChange={(color) => put({ color })} />
      </div>
      <div className="mt-2"><Slider name="Brightness" min={0} max={8} step={0.1} value={light.intensity} onChange={(intensity) => put({ intensity })} /></div>
    </div>
  );
}

function Stops({ id, name, back, value, onChange }: { id: string; name: string; back: React.ReactNode; value: Stop[] | null; onChange: (value: Stop[]) => void }) {
  const bar = React.useRef<HTMLDivElement>(null);
  const held = React.useRef(false);
  const [picked, pick] = React.useState(0);
  if (!value) return null;
  const at = Math.min(picked, value.length - 1);
  const stop = value[at];
  /** Puts the changed stop where it belongs and keeps hold of it. */
  const place = (list: Stop[], one: Stop) => {
    const sorted = inOrder(list);
    pick(sorted.indexOf(one));
    onChange(sorted);
  };
  const change = (change: Partial<Stop>) => {
    const next = { ...stop, ...change };
    place(value.map((other, i) => (i === at ? next : other)), next);
  };
  const add = (position: number) => {
    const next = { color: colorAt(value, position), position };
    place([...value, next], next);
  };
  const remove = () => {
    pick(Math.max(0, at - 1));
    onChange(value.filter((_, i) => i !== at));
  };
  const where = (event: React.PointerEvent) => {
    const box = bar.current!.getBoundingClientRect();
    return round(inside((event.clientX - box.left - 14) / (box.width - 28)));
  };
  const full = value.length >= 8;
  const few = value.length <= 2;
  // The widest space between two colors is where another one is missed.
  const gap = value.slice(1).reduce((best, next, i) => (next.position - value[i].position > best.size ? { size: next.position - value[i].position, at: (next.position + value[i].position) / 2 } : best), { size: 0, at: 0.5 });

  return (
    <div role="group" aria-labelledby={id} className="py-1.5 text-label">
      <div className="flex items-center gap-1">
        <span id={id} className="mr-auto">{name}</span>
        {back}
      </div>
      <div
        ref={bar}
        className="relative mt-1.5 h-11 cursor-copy touch-none"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          held.current = true;
          const width = bar.current!.clientWidth - 28;
          const box = bar.current!.getBoundingClientRect();
          const off = value.map((one) => Math.abs(event.clientX - box.left - 14 - one.position * width));
          const near = off.indexOf(Math.min(...off));
          if (off[near] < 16) pick(near);
          else if (!full) add(where(event));
          else held.current = false;
        }}
        onPointerMove={(event) => held.current && where(event) !== stop.position && change({ position: where(event) })}
        onLostPointerCapture={() => (held.current = false)}
      >
        <span aria-hidden className="absolute inset-x-0 inset-y-2 rounded-full border border-input" style={{ background: `linear-gradient(to right, ${inOrder(value).map(({ color, position }) => `${color} calc(14px + (100% - 28px) * ${position})`).join(", ")}), ${CHECKS}` }} />
        {value.map(({ color, position }, i) => (
          <span
            key={i}
            role="slider"
            tabIndex={0}
            aria-label={`Color ${i + 1} of ${value.length}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(position * 100)}
            aria-valuetext={`${color} at ${Math.round(position * 100)}%`}
            onFocus={() => pick(i)}
            onKeyDown={(event) => {
              const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
              if (step) change({ position: inside(round(position + step * (event.shiftKey ? 0.1 : 0.01))) });
              else if (!few && (event.key === "Delete" || event.key === "Backspace")) remove();
              else return;
              event.preventDefault();
            }}
            className={cn("absolute top-1/2 size-5 -translate-1/2 cursor-grab rounded-full border-3 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35)] outline-offset-3 outline-ring active:cursor-grabbing focus-visible:outline-2", i === at && "z-1 size-7 border-4")}
            style={{ left: `calc(14px + (100% - 28px) * ${position})`, background: color }}
          />
        ))}
      </div>
      <div className="flex items-center gap-1">
        <button type="button" disabled={full} onClick={() => add(round(gap.at))} title="Add a color" aria-label="Add a color" className={cn(small, "-ml-2")}><PlusIcon size={16} /></button>
        <button type="button" disabled={few} onClick={remove} title="Remove this color" aria-label="Remove this color" className={cn(small, "mr-auto")}><TrashIcon size={16} /></button>
        <label htmlFor={`${id}color`} className="sr-only">Color {at + 1}</label>
        <ColorField id={`${id}color`} name={`Color ${at + 1}`} value={stop.color} onChange={(color) => change({ color })} />
      </div>
    </div>
  );
}

const CHOOSE = { logo: { text: "Choose an SVG file", accept: ".svg,image/svg+xml" }, model: { text: "Choose a .glb file", accept: ".glb,.gltf,model/gltf-binary" } };

function Shapes({ id, name, back, control, value, moves, smooth, onChange }: Named & { control: Of<"shape" | "form">; value: Shape }) {
  const { files, bring } = useOwnFiles();
  const what = fileOf(value)?.what;
  const kinds = shapesFor(control);
  const start = shapeOf(control.default, value.type);
  return (
    <div className="py-1.5 text-label">
      <Head id={id} name={name} back={back} />
      <Menu id={id} className="mt-1.5" value={value.type} onChange={(type) => onChange(shapeOf(control.default, type))}>
        {(["Flat", "Solid", "Your own"] as const).map((family) => {
          const list = kinds.filter(([, kind]) => kind.family === family);
          return list.length > 0 && <optgroup key={family} label={family}>{list.map(([type, kind]) => <option key={type} value={type}>{kind.label}</option>)}</optgroup>;
        })}
      </Menu>
      {what && (
        <label className="mt-2 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-input px-4 outline-offset-2 outline-ring hover:bg-secondary has-focus-visible:outline-2">
          <UploadIcon size={16} className="shrink-0" />
          <span className="truncate">{files[what]?.name ?? CHOOSE[what].text}</span>
          <input
            type="file"
            accept={CHOOSE[what].accept}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void bring(what, file);
              // Choosing the same file once more, after it has been changed, counts too.
              event.target.value = "";
            }}
          />
        </label>
      )}
      <div className="mt-3 space-y-1">
        {paramsOf(value).filter(({ grain }) => !(grain && smooth)).map((param) => {
          const read = (shape: Shape) => (shape[param.key] ?? param.default) as number | Swing;
          return <Dial key={`${value.type}${param.key}`} name={param.label} track={trackOf(param)} value={read(value)} home={read(start)} rest={param.default} moves={moves && canRun(value) && !param.still} onChange={(next) => onChange({ ...value, [param.key]: next })} />;
        })}
      </div>
    </div>
  );
}

function Choices({ id, name, back, control, value, onChange }: { id: string; name: string; back: React.ReactNode; control: Of<"select" | "palette">; value: Value; onChange: (value: Value) => void }) {
  const palette = control.type === "palette";
  const options = palette ? Object.keys(control.options) : control.options;
  return (
    <fieldset className="py-1.5 text-label">
      <legend className="flex w-full items-center gap-1">
        <span className="mr-auto">{name}</span>
        {back}
        {palette && <span className="text-muted-foreground">{String(value)}</span>}
      </legend>
      <div className={cn("mt-1.5 flex flex-wrap", palette ? "gap-2" : "gap-1")}>
        {options.map((option, i) => {
          const text = (!palette && control.labels?.[i]) || String(option);
          if (!palette) return <Pill key={option} name={id} value={String(option)} text={text} checked={value === option} onPick={() => onChange(option)} />;
          return (
            <label key={option} className="relative cursor-pointer">
              <input type="radio" name={id} value={option} checked={value === option} aria-label={text} onChange={() => onChange(option)} className="peer absolute inset-0 opacity-0" />
              <span className="block size-11 overflow-hidden rounded-full border-3 border-transparent p-0.5 outline-offset-2 peer-checked:border-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                <span className="flex size-full overflow-hidden rounded-full">
                  {[control.options[option]].flat().map((color, n) => (
                    <span key={n} className="flex-1" style={{ background: color }} />
                  ))}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
