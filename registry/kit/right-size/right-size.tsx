"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { CheckIcon, ChevronDownIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SizeModel {
  id: string;
  name: string;
  /** What it is good at, in a few words. */
  note: string;
  /** Seconds for a normal answer. */
  seconds: number;
  /** What a normal answer costs, in your own unit. */
  cost: number;
  /** False for models that always work the same way. */
  thinks?: boolean;
}

export interface SizeChoice {
  model: string;
  /** From 0, quick, to 3, thorough. */
  effort: number;
}

export interface RightSizeProps extends Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  models: SizeModel[];
  value?: SizeChoice;
  defaultValue?: SizeChoice;
  onValueChange?: (value: SizeChoice) => void;
  /** Writes a cost, such as "2 credits". */
  formatCost?: (cost: number) => string;
  /** How much longer and dearer an answer gets at each effort. */
  growth?: number[];
  title?: string;
}

const WORDS = ["Quick", "Normal", "Careful", "Thorough"];
const time = (seconds: number) => (seconds < 55 ? `${Math.max(1, Math.round(seconds))} s` : `${Math.round(seconds / 60)} min`);

/** Picks a model and how hard it should think, and says what that means in time and cost before you send. */
export function RightSize({ models, value, defaultValue, onValueChange, formatCost = (cost) => `${cost < 10 ? Math.round(cost * 10) / 10 : Math.round(cost)} credits`, growth = [0.5, 1, 2.5, 6], title = "Who answers", className, ...props }: RightSizeProps) {
  const [own, setOwn] = React.useState<SizeChoice>(defaultValue ?? { model: models[0].id, effort: 1 });
  const now = value ?? own;
  const model = models.find((one) => one.id === now.model) ?? models[0];
  const thinks = model.thinks !== false;
  const factor = thinks ? growth[now.effort] : 1;
  const id = React.useId();
  // One scale for all of them, so the bars can be compared.
  const slowest = Math.log(Math.max(...models.map((one) => one.seconds * (one.thinks === false ? 1 : growth[3]))) + 1);
  const change = (next: SizeChoice) => {
    setOwn(next);
    onValueChange?.(next);
  };

  return (
    <Popover.Root>
      <Popover.Trigger className={cn("inline-flex h-11 items-center gap-2 rounded-full border bg-background pr-3 pl-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-accent", className)} {...props}>
        {model.name}
        {thinks && <span className="font-normal text-muted-foreground">{WORDS[now.effort]}</span>}
        <ChevronDownIcon size={16} className="text-muted-foreground" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="start" sideOffset={8} collisionPadding={12} className="z-50">
          <Popover.Popup className="w-84 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) rounded-3xl border bg-popover p-2 text-sm text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="sr-only">{title}</Popover.Title>
            <div role="radiogroup" aria-label={title}>
              {models.map((one) => {
                const mine = one.id === model.id;
                const takes = one.seconds * (one.thinks === false ? 1 : growth[now.effort]);
                return (
                  <label key={one.id} className="relative flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-accent has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                    <input type="radio" name={`${id}model`} value={one.id} checked={mine} onChange={() => change({ ...now, model: one.id })} className="sr-only" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-medium">{one.name}</span>
                        <span className="text-xs text-muted-foreground">about {time(takes)}</span>
                      </span>
                      <span className="block text-muted-foreground">{one.note}</span>
                      <span aria-hidden className="mt-2 block h-1 rounded-full bg-foreground/10">
                        <span className={cn("block h-full rounded-full transition-[width,background-color] duration-400 ease-out motion-reduce:transition-none", mine ? "bg-foreground" : "bg-foreground/35")} style={{ width: `${Math.max(3, (Math.log(takes + 1) / slowest) * 100)}%` }} />
                      </span>
                    </span>
                    <CheckIcon size={18} className={cn("shrink-0", !mine && "invisible")} />
                  </label>
                );
              })}
            </div>
            <div className={"mt-2 border-t px-3 pt-3.5 pb-2"}>
              <label htmlFor={`${id}effort`} className="flex items-baseline justify-between font-medium">
                How hard it thinks
                <span className="font-normal text-muted-foreground">{thinks ? WORDS[now.effort] : "Always the same"}</span>
              </label>
              <span className={cn("relative mt-1 flex h-11 items-center transition-opacity duration-200", !thinks && "opacity-50")}>
                <span aria-hidden className="absolute inset-x-0 h-2 rounded-full bg-foreground/10">
                  <span className="block h-full min-w-2 rounded-full bg-foreground transition-[width] duration-200 ease-out motion-reduce:transition-none" style={{ width: thinks ? `${(now.effort / 3) * 100}%` : 0 }} />
                </span>
                {WORDS.map((word, i) => (
                  <span key={word} aria-hidden className={cn("absolute size-1 -translate-x-1/2 rounded-full", i <= now.effort && thinks ? "bg-background" : "bg-foreground/40")} style={{ left: `calc(0.625rem + ${i / 3} * (100% - 1.25rem))` }} />
                ))}
                <span aria-hidden className={cn("absolute size-6 -translate-x-1/2 rounded-full border-2 border-foreground bg-background shadow-sm transition-[left] duration-200 ease-out motion-reduce:transition-none", !thinks && "hidden")} style={{ left: `calc(0.625rem + ${now.effort / 3} * (100% - 1.25rem))` }} />
                <input
                  id={`${id}effort`}
                  type="range"
                  min={0}
                  max={3}
                  step={1}
                  disabled={!thinks}
                  value={now.effort}
                  aria-valuetext={WORDS[now.effort]}
                  onChange={(event) => change({ ...now, effort: Number(event.target.value) })}
                  className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
                />
                <span aria-hidden className="pointer-events-none absolute -inset-x-1 inset-y-1.5 rounded-full ring-ring/50 peer-focus-visible:ring-3" />
              </span>
              <p role="status" className="text-muted-foreground">
                An answer takes about <span className="font-medium text-foreground">{time(model.seconds * factor)}</span> and <span className="font-medium text-foreground">{formatCost(model.cost * factor)}</span>.
              </p>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
