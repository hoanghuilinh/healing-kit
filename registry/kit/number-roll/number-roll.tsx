"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface NumberRollProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number;
  /** Any BCP 47 language tag. Sets separators, digits order and currency position. */
  locale?: string;
  /** Intl.NumberFormat options: currency, unit, compact, decimals. */
  format?: Intl.NumberFormatOptions;
  /** Roll time in milliseconds. */
  duration?: number;
  /** Delay between neighboring digits, in milliseconds. Small digits settle first. */
  stagger?: number;
  /** Tell screen readers about every change. Leave off for numbers that tick often. */
  announce?: boolean;
}

const CSS = `
@property --roll { syntax: "<number>"; inherits: true; initial-value: 0; }
.kit-roll { transition: --roll var(--roll-time) cubic-bezier(0.16, 1, 0.3, 1) var(--roll-delay); }
.kit-roll > span { transform: translateY(calc((mod(var(--digit) - var(--roll) + 5, 10) - 5) * 100%)); }
@media (prefers-reduced-motion: reduce) { .kit-roll { transition: none; } }`;

/** A number whose digits roll the short way to their new value, in any locale. */
export function NumberRoll({
  value,
  locale = "en-US",
  format,
  duration = 900,
  stagger = 40,
  announce = false,
  className,
  ...props
}: NumberRollProps) {
  const formatter = new Intl.NumberFormat(locale, { ...format, numberingSystem: "latn" });
  const text = formatter.format(value);
  const parts = formatter.formatToParts(value);

  // Each column keeps an endless position, so 9 to 10 rolls one step on, not nine steps back.
  const [state, setState] = React.useState(() => ({ value, wheels: spin({}, parts, 1) }));
  if (state.value !== value) {
    setState({ value, wheels: spin(state.wheels, parts, value >= state.value ? 1 : -1) });
  }

  const cells = columns(parts);
  return (
    <span className={cn("inline-flex tabular-nums", className)} {...props}>
      <style href="kit-number-roll" precedence="default">
        {CSS}
      </style>
      <span className="sr-only" role={announce ? "status" : undefined}>
        {text}
      </span>
      <span aria-hidden className="inline-flex whitespace-pre">
        {cells.map(({ key, char, place }) =>
          place === null ? (
            <span key={key}>{char}</span>
          ) : (
            <span
              key={key}
              className="kit-roll relative inline-block overflow-y-clip"
              style={
                {
                  "--roll": state.wheels[key] ?? Number(char),
                  "--roll-time": `${duration}ms`,
                  "--roll-delay": `${Math.max(0, place) * stagger}ms`,
                  maskImage: "linear-gradient(transparent, #000 12%, #000 88%, transparent)",
                } as React.CSSProperties
              }
            >
              <span className="invisible inline-block">{char}</span>
              {Array.from({ length: 10 }, (_, n) => (
                <span key={n} className="absolute inset-0 text-center" style={{ "--digit": n } as React.CSSProperties}>
                  {n}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </span>
  );
}

interface Cell {
  key: string;
  char: string;
  /** Power of ten, or null for separators and symbols. */
  place: number | null;
}

/** Keys digits by place value, so the ones column stays the ones column when the number grows. */
function columns(parts: Intl.NumberFormatPart[]): Cell[] {
  let place = parts.reduce((sum, part) => sum + (part.type === "integer" ? part.value.length : 0), 0);
  return parts.flatMap((part, i): Cell[] => {
    if (part.type !== "integer" && part.type !== "fraction")
      return [{ key: `${part.type}-${part.type === "group" ? place : i < 2 ? "start" : "end"}`, char: part.value, place: null }];
    return [...part.value].map((char) => {
      place -= 1;
      return { key: `digit-${place}`, char, place };
    });
  });
}

function spin(wheels: Record<string, number>, parts: Intl.NumberFormatPart[], direction: 1 | -1) {
  const next: Record<string, number> = {};
  for (const { key, char, place } of columns(parts)) {
    if (place === null) continue;
    const from = wheels[key] ?? 0;
    const at = ((from % 10) + 10) % 10;
    const turn = (((Number(char) - at) * direction) % 10 + 10) % 10;
    next[key] = from + turn * direction;
  }
  return next;
}
