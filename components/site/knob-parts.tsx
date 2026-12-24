"use client";

import * as React from "react";
import { ChevronDownIcon, RulerIcon, UndoIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export const field = "h-11 rounded-lg border border-input bg-transparent text-base md:h-9 md:text-label";
export const round = (n: number, step = 0.01) => Number((Math.round(n / step) * step).toFixed(4));
export const inside = (n: number) => Math.min(1, Math.max(0, n));
export const percent = (n: number) => `${Math.round(n * 100)}%`;

export function PutBack({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button type="button" title={`Put ${name} back`} aria-label={`Put ${name} back`} onClick={onClick} className="-my-1 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground max-lg:hidden">
      <UndoIcon size={13} />
    </button>
  );
}

/** The small round marks around a number, which say how it is given. */
export const mark = "relative z-1 grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground after:absolute after:-inset-1 hover:bg-secondary hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground max-lg:after:-inset-2";

/** Changes between a part of the frame and pixels, which stay what they are when the frame does not. */
export function RulerButton({ name, on, onClick }: { name: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-label={`Measure ${name} in pixels`} title={on ? `Let ${name} grow with the frame` : `Measure ${name} in pixels`} onClick={onClick} className={cn(mark, "-my-1")}>
      <RulerIcon size={15} />
    </button>
  );
}

/** A number to type, where the slider is too coarse for it. */
export function Typed({ name, value, onChange }: { name: string; value: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = React.useState<string | null>(null);
  return (
    <input
      aria-label={`${name}, pixels`}
      inputMode="numeric"
      autoComplete="off"
      maxLength={5}
      value={draft ?? String(value)}
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        setDraft(event.target.value);
        const next = Math.round(Number(event.target.value));
        if (event.target.value.trim() && Number.isFinite(next)) onChange(next);
      }}
      onKeyDown={(event) => {
        const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
        if (event.key === "Enter") setDraft(null);
        if (!step) return;
        event.preventDefault();
        setDraft(null);
        onChange(value + step * (event.shiftKey ? 10 : 1));
      }}
      onBlur={() => setDraft(null)}
      style={{ width: `${Math.max(3, (draft ?? String(value)).length) + 1}ch` }}
      className="-my-1 h-7 rounded-md bg-secondary text-center text-base tabular-nums outline-ring focus:outline-2 md:text-label"
    />
  );
}

export function Head({ id, name, back }: { id?: string; name: string; back: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1">
      <label htmlFor={id} className="mr-auto">{name}</label>
      {back}
    </div>
  );
}

export function Menu({ className, children, onChange, ...props }: Omit<React.ComponentProps<"select">, "onChange"> & { onChange: (value: string) => void }) {
  return (
    <span className={cn("relative block", className)}>
      <select {...props} onChange={(event) => onChange(event.target.value)} className={cn(field, "w-full appearance-none truncate pr-9 pl-3 [&_option]:bg-popover [&_optgroup]:bg-popover")}>{children}</select>
      <ChevronDownIcon size={15} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground" />
    </span>
  );
}

/** A few short words to choose from, side by side. */
export function Pills<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: Record<T, string>; onChange: (value: T) => void }) {
  const id = React.useId();
  return (
    <fieldset className="flex flex-wrap gap-1">
      <legend className="sr-only">{name}</legend>
      {(Object.keys(options) as T[]).map((option) => <Pill key={option} name={id} value={option} text={options[option]} checked={value === option} onPick={() => onChange(option)} />)}
    </fieldset>
  );
}
export function Pill({ name, value, text, checked, onPick }: { name: string; value: string; text: string; checked: boolean; onPick: () => void }) {
  return (
    <label className="relative cursor-pointer">
      <input type="radio" name={name} value={value} checked={checked} onChange={onPick} className="peer absolute inset-0 opacity-0" />
      <span className="flex h-11 items-center rounded-full px-3 text-muted-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring hover:text-foreground md:h-9">{text}</span>
    </label>
  );
}

interface LineProps {
  id?: string;
  htmlFor?: string;
  name: string;
  back?: React.ReactNode;
  /** The number, in words. */
  shown: string;
  /** Takes the place of the number. */
  typed?: React.ReactNode;
  /** What sits at the end of it. */
  aside?: React.ReactNode;
}

/** The name and the number over a slider. */
export function Line({ id, htmlFor, name, back, shown, typed, aside }: LineProps) {
  const Name = htmlFor ? "label" : "span";
  return (
    <div className={cn("flex items-center gap-1 text-label", aside ? "-mb-3 h-7 max-lg:-mb-1" : "-mb-2")}>
      <Name id={id} htmlFor={htmlFor} className="mr-auto">{name}</Name>
      {back}
      {typed ?? <output htmlFor={htmlFor} className="text-muted-foreground tabular-nums">{shown}</output>}
      {aside}
    </div>
  );
}

interface SliderProps extends Pick<LineProps, "name" | "back" | "typed" | "aside"> {
  min: number;
  max: number;
  step: number;
  /** Null while something else moves it. */
  value: number | null;
  /** Where it was to begin with: marked on the track, and the thumb catches on it. */
  home?: number | null;
  /** What it says, if that is not the number itself. */
  shown?: string;
  onChange: (value: number) => void;
}

export function Slider({ name, min, max, step, value, home = null, shown = String(value), back, typed, aside, onChange }: SliderProps) {
  const id = React.useId();
  const byHand = React.useRef(false);
  const share = (n: number) => (n - min) / (max - min);
  return (
    <div>
      <Line htmlFor={id} name={name} back={back} shown={shown} typed={typed} aside={aside} />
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
