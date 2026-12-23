"use client";

import * as React from "react";
import { ChevronDownIcon, UploadIcon, PlusIcon, TrashIcon, UndoIcon } from "@healing-icons/react";

import { alphaOf, colorAt, inOrder, solid } from "@/lib/colors";
import { readColor, same, type Control, type Point, type Shape, type Stop, type Value } from "@/lib/controls";
import { paramsOf, shapeOf, shapesLike, SVG_SHAPES } from "@/lib/shapes";
import { cn } from "@/lib/utils";

import { Pictures } from "./pictures";

type Of<T extends Control["type"]> = Extract<Control, { type: T }>;
/** An SVG the visitor chose. It never leaves their browser. */
export interface OwnFile {
  name: string;
  url: string;
}
export interface KnobProps {
  control: Control;
  value: Value;
  onChange: (value: Value) => void;
  /** Says which point is under the pointer or the keyboard, so the picture can show where it is. */
  onHold?: (prop: string | null) => void;
  logo?: OwnFile;
  onLogo?: (file: OwnFile) => void;
}

export const nameOf = ({ label, prop }: Control) => label ?? prop.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()).replace(/ ./g, (c) => c.toLowerCase());
const field = "h-11 rounded-lg border border-input bg-transparent text-base md:h-9 md:text-label";
const round = (n: number, step = 0.01) => Number((Math.round(n / step) * step).toFixed(4));
const inside = (n: number) => Math.min(1, Math.max(0, n));

export function Knob(props: KnobProps) {
  const { control, value, onChange } = props;
  const id = React.useId();
  const name = nameOf(control);
  const back = same(control, value) ? null : <PutBack name={name} onClick={() => onChange(control.default)} />;

  switch (control.type) {
    case "range":
      return <Slider id={id} name={name} {...control} home={control.default} value={value as number | null} idle={control.preview ? "playing" : "moving"} back={back} onChange={onChange} />;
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
      return <Pad {...props} id={id} name={name} back={back} control={control} value={value as Point | null} />;
    case "stops":
      return <Stops id={id} name={name} back={back} value={value as Stop[] | null} onChange={onChange} />;
    case "shape":
    case "form":
      return <Shapes {...props} id={id} name={name} back={back} control={control} value={value as Shape} />;
    case "picture":
      return (
        <div className="py-1.5 text-label">
          <Head name={name} back={back} />
          <Pictures all value={String(value)} onPick={onChange} className="mt-1 -ml-1 flex-wrap" />
        </div>
      );
    default:
      return control.type === "select" && control.labels && !fits(control) ? (
        <div className="py-1.5 text-label">
          <Head id={id} name={name} back={back} />
          <Menu id={id} value={String(value)} onChange={(next) => onChange(control.options.find((option) => String(option) === next)!)}>
            {control.options.map((option, i) => <option key={option} value={option}>{control.labels![i]}</option>)}
          </Menu>
        </div>
      ) : (
        <Choices id={id} name={name} back={back} control={control} value={value} onChange={onChange} />
      );
  }
}

/** Few and short options lie side by side, anything longer goes into a menu. */
const fits = ({ options, labels }: Of<"select">) => options.length < 5 && labels!.join("").length + options.length * 5 < 38;

function PutBack({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button type="button" title={`Put ${name} back`} aria-label={`Put ${name} back`} onClick={onClick} className="-my-1 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground max-lg:hidden">
      <UndoIcon size={13} />
    </button>
  );
}

function Head({ id, name, back }: { id?: string; name: string; back: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1">
      <label htmlFor={id} className="mr-auto">{name}</label>
      {back}
    </div>
  );
}

function Menu({ className, children, onChange, ...props }: Omit<React.ComponentProps<"select">, "onChange"> & { onChange: (value: string) => void }) {
  return (
    <span className="relative mt-1.5 block">
      <select {...props} onChange={(event) => onChange(event.target.value)} className={cn(field, "w-full appearance-none truncate pr-9 pl-3 [&_option]:bg-popover [&_optgroup]:bg-popover", className)}>{children}</select>
      <ChevronDownIcon size={15} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground" />
    </span>
  );
}

interface SliderProps {
  id: string;
  name: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  /** Says 0 to 1 as 0% to 100%. */
  percent?: boolean;
  value: number | null;
  /** Where it was to begin with: marked on the track, and the thumb catches on it. */
  home: number | null;
  /** What to say while it has no number of its own. */
  idle?: string;
  back?: React.ReactNode;
  onChange: (value: number) => void;
}

function Slider({ id, name, min, max, step, unit, percent, value, home, idle = "moving", back, onChange }: SliderProps) {
  const byHand = React.useRef(false);
  const share = (n: number) => (n - min) / (max - min);
  const shown = value === null ? idle : percent ? `${Math.round(value * 100)}%` : `${value}${unit ? ` ${unit}` : ""}`;
  return (
    <div>
      <div className="-mb-2 flex items-center gap-1 text-label">
        <label htmlFor={id} className="mr-auto">{name}</label>
        {back}
        <output htmlFor={id} className="text-muted-foreground tabular-nums">{shown}</output>
      </div>
      <div className="relative">
        {home !== null && <span aria-hidden className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-muted-foreground" style={{ left: `calc(0.5625rem + (100% - 1.125rem) * ${share(home)})` }} />}
        <input
          id={id}
          type="range"
          className={cn("knob relative", value === null && "opacity-45")}
          min={min}
          max={max}
          step={step}
          value={value ?? (min + max) / 2}
          aria-valuetext={shown}
          style={{ "--at": `${value === null ? 0 : share(value) * 100}%` } as React.CSSProperties}
          onPointerDown={() => (byHand.current = true)}
          onKeyDown={() => (byHand.current = false)}
          onChange={(event) => {
            const next = Number(event.target.value);
            onChange(byHand.current && home !== null && Math.abs(share(next) - share(home)) < 0.015 ? home : next);
          }}
        />
      </div>
    </div>
  );
}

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

function Pad({ id, name, back, control, value, onChange, onHold }: Omit<KnobProps, "control" | "value"> & { id: string; name: string; back: React.ReactNode; control: Of<"point">; value: Point | null }) {
  const held = React.useRef(false);
  const at = value ?? { x: 0.5, y: 0.5 };
  const home = control.default;
  const percent = ({ x, y }: Point) => `${Math.round(x * 100)}%, ${Math.round(y * 100)}%`;
  const hold = (on: boolean) => onHold?.(on ? control.prop : null);
  const move = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const catchOn = (n: number, on: number | undefined) => (on !== undefined && Math.abs(n - on) < 0.025 ? on : Math.abs(n - 0.5) < 0.025 ? 0.5 : round(n));
    onChange({ x: catchOn(inside((event.clientX - box.left) / box.width), home?.x), y: catchOn(inside((event.clientY - box.top) / box.height), home?.y) });
  };
  return (
    <div className="py-1.5 text-label">
      <div className="flex items-center gap-1">
        <span id={id} className="mr-auto">{name}</span>
        {back}
        <output className="text-muted-foreground tabular-nums">{value ? percent(value) : "moving"}</output>
      </div>
      <div
        role="group"
        aria-labelledby={id}
        className="relative mt-1.5 h-24 cursor-crosshair touch-none overflow-hidden rounded-lg bg-secondary outline-offset-2 outline-ring has-focus-visible:outline-2"
        onPointerEnter={() => hold(true)}
        onPointerLeave={() => !held.current && hold(false)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          held.current = true;
          hold(true);
          move(event);
        }}
        onPointerMove={(event) => held.current && move(event)}
        onPointerUp={() => (held.current = false)}
        onLostPointerCapture={(event) => {
          held.current = false;
          if (event.pointerType !== "mouse") hold(false);
        }}
        onKeyDown={(event) => {
          const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
          if (!step) return;
          event.preventDefault();
          const by = event.shiftKey ? 0.1 : 0.01;
          onChange({ x: round(at.x + step[0] * by), y: round(at.y + step[1] * by) });
        }}
      >
        <span aria-hidden className="absolute inset-y-0 w-px bg-input" style={{ left: `${inside(at.x) * 100}%` }} />
        <span aria-hidden className="absolute inset-x-0 h-px bg-input" style={{ top: `${inside(at.y) * 100}%` }} />
        <span aria-hidden className={cn("absolute size-4.5 -translate-1/2 rounded-full bg-foreground ring-4 ring-secondary", !value && "opacity-45")} style={{ left: `${inside(at.x) * 100}%`, top: `${inside(at.y) * 100}%` }} />
        {(["x", "y"] as const).map((axis) => (
          <input key={axis} type="range" min={-1} max={2} step={0.01} value={at[axis]} aria-label={`${name}, ${axis === "x" ? "left to right" : "top to bottom"}`} aria-valuetext={value ? `${Math.round(at[axis] * 100)}%` : "moving"} onChange={(event) => onChange({ ...at, [axis]: Number(event.target.value) })} onFocus={() => hold(true)} onBlur={() => hold(false)} className="sr-only" />
        ))}
      </div>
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
        <button type="button" disabled={full} onClick={() => add(round(gap.at))} title="Add a color" aria-label="Add a color" className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40 max-lg:size-11"><PlusIcon size={16} /></button>
        <button type="button" disabled={few} onClick={remove} title="Remove this color" aria-label="Remove this color" className="mr-auto grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40 max-lg:size-11"><TrashIcon size={16} /></button>
        <label htmlFor={`${id}color`} className="sr-only">Color {at + 1}</label>
        <ColorField id={`${id}color`} name={`Color ${at + 1}`} value={stop.color} onChange={(color) => change({ color })} />
      </div>
    </div>
  );
}

function Shapes({ id, name, back, control, value, onChange, logo, onLogo }: Omit<KnobProps, "control" | "value"> & { id: string; name: string; back: React.ReactNode; control: Of<"shape" | "form">; value: Shape }) {
  const kinds = Object.entries(shapesLike(value));
  const start = shapeOf(control.default, value.type);
  return (
    <div className="py-1.5 text-label">
      <Head id={id} name={name} back={back} />
      <Menu id={id} value={value.type} onChange={(type) => onChange(shapeOf(control.default, type))}>
        {(["Flat", "Solid", "Your own"] as const).map((family) => {
          const list = kinds.filter(([, kind]) => kind.family === family);
          return list.length > 0 && <optgroup key={family} label={family}>{list.map(([type, kind]) => <option key={type} value={type}>{kind.label}</option>)}</optgroup>;
        })}
      </Menu>
      {SVG_SHAPES.includes(value.type) && (
        <label className="mt-2 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-input px-4 outline-offset-2 outline-ring hover:bg-secondary has-focus-visible:outline-2">
          <UploadIcon size={16} className="shrink-0" />
          <span className="truncate">{logo ? logo.name : "Choose an SVG file"}</span>
          <input type="file" accept=".svg,image/svg+xml" className="sr-only" onChange={(event) => event.target.files?.[0] && onLogo?.({ name: event.target.files[0].name, url: URL.createObjectURL(event.target.files[0]) })} />
        </label>
      )}
      <div className="mt-3 space-y-1">
        {paramsOf(value).map(({ key, label, min, max, step, default: own }) => {
          const now = value[key] ?? own;
          const home = start[key] ?? own;
          return <Slider key={`${value.type}${key}`} id={`${id}${key}`} name={label} min={min} max={max} step={step} value={typeof now === "number" ? now : null} home={typeof home === "number" ? home : null} idle="turning" onChange={(next) => onChange({ ...value, [key]: next })} />;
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
          return (
            <label key={option} className="relative cursor-pointer">
              <input type="radio" name={id} value={option} checked={value === option} aria-label={text} onChange={() => onChange(option)} className="peer absolute inset-0 opacity-0" />
              {palette ? (
                <span className="block size-11 overflow-hidden rounded-full border-3 border-transparent p-0.5 outline-offset-2 peer-checked:border-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                  <span className="flex size-full overflow-hidden rounded-full">
                    {[control.options[option]].flat().map((color, n) => (
                      <span key={n} className="flex-1" style={{ background: color }} />
                    ))}
                  </span>
                </span>
              ) : (
                <span className="flex h-11 items-center rounded-full px-3.5 text-muted-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring hover:text-foreground md:h-9">{text}</span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
