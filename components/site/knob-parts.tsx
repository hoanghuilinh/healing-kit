"use client";

import * as React from "react";
import { ChevronDownIcon, UndoIcon } from "@healing-icons/react";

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
      <span className="flex h-11 items-center rounded-full px-3.5 text-muted-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring hover:text-foreground md:h-9">{text}</span>
    </label>
  );
}

/** The name and the number over a slider. `aside` is what sits at the end of it. */
export function Line({ id, htmlFor, name, back, shown, aside }: { id?: string; htmlFor?: string; name: string; back?: React.ReactNode; shown: string; aside?: React.ReactNode }) {
  const Name = htmlFor ? "label" : "span";
  return (
    <div className={cn("flex items-center gap-1 text-label", aside ? "-mb-3 h-7 max-lg:-mb-1" : "-mb-2")}>
      <Name id={id} htmlFor={htmlFor} className="mr-auto">{name}</Name>
      {back}
      <output htmlFor={htmlFor} className="text-muted-foreground tabular-nums">{shown}</output>
      {aside}
    </div>
  );
}

interface SliderProps {
  name: string;
  min: number;
  max: number;
  step: number;
  /** Null while something else moves it. */
  value: number | null;
  /** Where it was to begin with: marked on the track, and the thumb catches on it. */
  home?: number | null;
  /** What it says, if that is not the number itself. */
  shown?: string;
  back?: React.ReactNode;
  aside?: React.ReactNode;
  onChange: (value: number) => void;
}

export function Slider({ name, min, max, step, value, home = null, shown = String(value), back, aside, onChange }: SliderProps) {
  const id = React.useId();
  const byHand = React.useRef(false);
  const share = (n: number) => (n - min) / (max - min);
  return (
    <div>
      <Line htmlFor={id} name={name} back={back} shown={shown} aside={aside} />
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
