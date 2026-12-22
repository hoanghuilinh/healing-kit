"use client";

import * as React from "react";
import { CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { NumberRoll } from "@/components/ui/number-roll";

export interface PricingFitPlan {
  name: string;
  text: string;
  /** Price of a month, before anything is added. */
  base: number;
  /** Added for each unit past the ones included. */
  each?: number;
  /** Units included in the base price. */
  included?: number;
  /** Most units this plan can take. Leave out for no limit. */
  max?: number;
  points: string[];
  action: string;
  href?: string;
}

export interface PricingFitProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title: React.ReactNode;
  text?: React.ReactNode;
  plans: PricingFitPlan[];
  /** What the slider counts, in singular and plural. */
  unit?: [string, string];
  /** Stops on the slider. */
  stops?: number[];
  /** Which stop it starts on. */
  defaultStop?: number;
  /** Share taken off when paying by the year, from 0 to 1. */
  yearly?: number;
  locale?: string;
  currency?: string;
  onChoose?: (plan: PricingFitPlan, units: number, yearly: boolean) => void;
}

/** Pricing that answers "which one is for me". Set your size and the cheapest plan that fits steps forward. */
export function PricingFit({
  title,
  text,
  plans,
  unit = ["person", "people"],
  stops = [1, 3, 5, 10, 20, 50, 100],
  defaultStop = 2,
  yearly = 0.2,
  locale = "en-US",
  currency = "USD",
  onChoose,
  className,
  ...props
}: PricingFitProps) {
  const id = React.useId();
  const [stop, setStop] = React.useState(defaultStop);
  const [byYear, setByYear] = React.useState(true);
  const units = stops[Math.min(stop, stops.length - 1)];

  const priced = plans.map((plan) => ({
    plan,
    fits: units <= (plan.max ?? Infinity),
    price: (plan.base + Math.max(0, units - (plan.included ?? 1)) * (plan.each ?? 0)) * (byYear ? 1 - yearly : 1),
  }));
  const best = priced.filter((entry) => entry.fits).sort((a, b) => a.price - b.price)[0]?.plan;
  const share = (stop / Math.max(1, stops.length - 1)) * 100;

  return (
    <section aria-labelledby={`${id}title`} className={cn("@container w-full", className)} {...props}>
      <div className="flex flex-col gap-8 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <div className="max-w-md">
          <h2 id={`${id}title`} className="text-4xl font-semibold tracking-tight text-balance">
            {title}
          </h2>
          {text && <p className="mt-3 text-lg text-muted-foreground">{text}</p>}
        </div>
        <div className="w-full @3xl:w-80">
          <label htmlFor={`${id}size`} className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">Your size</span>
            <span className="font-medium tabular-nums">
              {units} {units === 1 ? unit[0] : unit[1]}
            </span>
          </label>
          <span className="relative mt-2 flex h-11 items-center">
            <span aria-hidden className="absolute inset-x-0 h-1.5 rounded-full bg-muted" />
            <span aria-hidden className="absolute left-0 h-1.5 rounded-full bg-primary transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${share}%` }} />
            {/* The thumb sits on top of a full size range input, so touch and keys work as usual. */}
            <input
              id={`${id}size`}
              type="range"
              min={0}
              max={stops.length - 1}
              value={stop}
              aria-valuetext={`${units} ${units === 1 ? unit[0] : unit[1]}`}
              onChange={(event) => setStop(Number(event.target.value))}
              className="peer absolute inset-0 w-full cursor-pointer opacity-0"
            />
            <span aria-hidden className="pointer-events-none absolute size-6 -translate-x-1/2 rounded-full border-2 border-primary bg-background shadow-sm transition-[left] duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-ring/50 motion-reduce:transition-none" style={{ left: `calc(${share}% + ${12 - share * 0.24}px)` }} />
          </span>
          {yearly > 0 && (
            <label className="mt-1 flex h-11 cursor-pointer items-center justify-between text-sm">
              <span>Pay by the year, {Math.round(yearly * 100)}% less</span>
              <span className="relative">
                <input type="checkbox" role="switch" checked={byYear} onChange={(event) => setByYear(event.target.checked)} className="peer absolute inset-0 cursor-pointer opacity-0" />
                <span aria-hidden className="block h-7 w-12 rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 motion-reduce:transition-none" />
                <span aria-hidden className="pointer-events-none absolute top-1 left-1 size-5 rounded-full bg-background shadow-sm transition-transform duration-200 peer-checked:translate-x-5 motion-reduce:transition-none" />
              </span>
            </label>
          )}
        </div>
      </div>

      <ul className="mt-10 grid gap-3 @3xl:auto-cols-fr @3xl:grid-flow-col">
        {priced.map(({ plan, fits, price }) => {
          const on = plan === best;
          const Tag = plan.href ? "a" : "button";
          return (
            <li key={plan.name} className={cn("flex flex-col rounded-3xl p-6 transition-colors duration-400 motion-reduce:transition-none", on ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
              <div className="flex min-h-7 items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                {on && <span className="rounded-full bg-primary-foreground px-2.5 py-1 text-xs font-medium text-primary">Fits you best</span>}
              </div>
              <p className={cn("mt-1 text-sm", !on && "text-foreground/75")}>{plan.text}</p>
              <p className="mt-6 min-h-14">
                {fits ? (
                  <>
                    <NumberRoll value={Math.round(price)} locale={locale} format={{ style: "currency", currency, maximumFractionDigits: 0 }} className="text-4xl font-semibold tracking-tight" />
                    <span className={cn("block text-sm", !on && "text-foreground/75")}>{price ? (byYear && yearly ? "a month, billed yearly" : "a month") : "for as long as you like"}</span>
                  </>
                ) : (
                  <span className="block pt-2 text-foreground/75">
                    Up to {plan.max} {plan.max === 1 ? unit[0] : unit[1]}
                  </span>
                )}
              </p>
              <ul className="mt-6 mb-8 space-y-2.5 text-sm">
                {plan.points.map((point) => (
                  <li key={point} className="flex gap-2.5">
                    <CheckIcon size={17} className="mt-px shrink-0" /> {point}
                  </li>
                ))}
              </ul>
              <Tag
                {...(plan.href ? { href: plan.href } : { type: "button" as const, disabled: !fits })}
                onClick={() => onChoose?.(plan, units, byYear)}
                className={cn(
                  "mt-auto flex h-12 items-center justify-center rounded-full text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                  on ? "bg-primary-foreground text-primary hover:bg-primary-foreground/90" : "bg-background text-foreground hover:bg-background/70",
                )}
              >
                {plan.action}
              </Tag>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
