"use client";

import * as React from "react";

import type { Control, Value } from "@/lib/controls";
import { cn } from "@/lib/utils";

const label = (prop: string) => prop.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()).replace(/ ./g, (c) => c.toLowerCase());

export function Knob({ control, value, onChange }: { control: Control; value: Value; onChange: (value: Value) => void }) {
  const id = React.useId();
  const name = label(control.prop);

  if (control.type === "range") {
    const share = ((Number(value) - control.min) / (control.max - control.min)) * 100;
    const shown = `${value}${control.unit ? ` ${control.unit}` : ""}`;
    return (
      <div>
        <div className="-mb-2 flex justify-between text-label">
          <label htmlFor={id}>{name}</label>
          <output htmlFor={id} className="text-muted-foreground tabular-nums">{shown}</output>
        </div>
        <input id={id} type="range" className="knob" min={control.min} max={control.max} step={control.step} value={Number(value)} aria-valuetext={shown} style={{ "--at": `${share}%` } as React.CSSProperties} onChange={(event) => onChange(Number(event.target.value))} />
      </div>
    );
  }
  if (control.type === "switch")
    return (
      <div className="flex min-h-11 items-center justify-between text-label">
        <span id={id}>{name}</span>
        <button type="button" role="switch" aria-checked={Boolean(value)} aria-labelledby={id} onClick={() => onChange(!value)} className="group flex h-11 w-12 items-center justify-end rounded-full">
          <span className="flex h-6 w-10 items-center rounded-full bg-input p-0.5 transition-colors group-aria-checked:bg-primary">
            <span className="size-5 rounded-full bg-background transition-[translate] duration-150 group-aria-checked:translate-x-4" />
          </span>
        </button>
      </div>
    );
  if (control.type === "text")
    return (
      <div className="py-1.5 text-label">
        <label htmlFor={id}>{name}</label>
        <input id={id} value={String(value)} maxLength={80} onChange={(event) => onChange(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base md:h-9 md:text-label" />
      </div>
    );

  const options = control.type === "palette" ? Object.keys(control.options) : control.options;
  return (
    <fieldset className="py-1.5 text-label">
      <legend className="flex w-full justify-between">
        {name}
        {control.type === "palette" && <span className="text-muted-foreground">{String(value)}</span>}
      </legend>
      <div className={cn("mt-1.5 flex flex-wrap", control.type === "palette" ? "gap-2" : "gap-1")}>
        {options.map((option) => (
          <label key={option} className="relative cursor-pointer">
            <input type="radio" name={id} value={option} checked={value === option} aria-label={option} onChange={() => onChange(option)} className="peer absolute inset-0 opacity-0" />
            {control.type === "palette" ? (
              <span className="block size-11 overflow-hidden rounded-full border-3 border-transparent p-0.5 outline-offset-2 peer-checked:border-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                <span className="flex size-full overflow-hidden rounded-full">
                  {[control.options[option]].flat().map((color, i) => (
                    <span key={i} className="flex-1" style={{ background: color }} />
                  ))}
                </span>
              </span>
            ) : (
              <span className="flex h-11 items-center rounded-full px-3.5 text-muted-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring hover:text-foreground md:h-9">{option}</span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
