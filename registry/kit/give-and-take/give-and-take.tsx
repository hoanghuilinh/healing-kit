"use client";

import * as React from "react";
import { LockIcon, LockOpenIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface GiveAndTakePart {
  id: string;
  label: string;
  /** Fill of the block. Dark text goes on top, so keep it light enough. */
  color?: string;
}

export interface GiveAndTakeProps extends Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  parts: GiveAndTakePart[];
  /** Percent for each part, in the order of `parts`. It always adds up to 100. */
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  /** Parts that start out held where they are, by id. */
  defaultHeld?: string[];
  /** What is being divided. Every part then shows what it comes to, to the last cent. */
  total?: number;
  currency?: string;
  locale?: string;
  /** Smallest change, in percent. */
  step?: number;
  /** Sends one number per part along with a form, as `name.id`. */
  name?: string;
}

const COLORS = ["#f2bf4e", "#e98a6b", "#8fc0a3", "#8fb2e0", "#d9c7e8", "#d8cdbb"];

const sum = (all: number[]) => all.reduce((a, b) => a + b, 0);
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Rounds every number to whole units and keeps the total: what is left over goes to those who lost the most in rounding. */
function round(raw: number[], total: number, unit = 1) {
  const whole = raw.map((one) => Math.floor(one / unit + 1e-6));
  const order = raw.map((one, i) => ({ i, lost: one / unit - whole[i] })).toSorted((a, b) => b.lost - a.lost);
  let left = Math.round(total / unit) - sum(whole);
  for (const { i } of order) if (left > 0) [whole[i], left] = [whole[i] + 1, left - 1];
  return whole.map((one) => one * unit);
}

/** One part is set, and the others that are free make room, each in proportion to what it has. */
function give(value: number[], at: number, to: number, held: boolean[], step: number) {
  const free = value.map((_, i) => i).filter((i) => i !== at && !held[i]);
  if (!free.length) return value;
  const had = sum(free.map((i) => value[i]));
  const next = [...value];
  next[at] = clamp(Math.round(to / step) * step, 0, had + value[at]);
  const rest = had + value[at] - next[at];
  const shares = round(free.map((i) => (had ? (value[i] / had) * rest : rest / free.length)), rest, step);
  free.forEach((i, n) => (next[i] = shares[n]));
  return next;
}

/** The border after `edge` moves. What one side gains, the other side loses, nearest first. */
function push(value: number[], edge: number, by: number, held: boolean[]) {
  const free = value.map((_, i) => i).filter((i) => !held[i]);
  const before = free.filter((i) => i <= edge).reverse();
  const after = free.filter((i) => i > edge);
  const [taker, givers] = by > 0 ? [before[0], after] : [after[0], before];
  if (taker === undefined) return value;
  const next = [...value];
  let need = Math.abs(by);
  for (const i of givers) {
    const got = Math.min(need, next[i]);
    next[i] -= got;
    next[taker] += got;
    need -= got;
  }
  return next;
}

const CSS = `@keyframes give-stuck { 20%, 60% { transform: translateX(-3px) } 40%, 80% { transform: translateX(3px) } }`;

/** Percentages that cannot help but add up to 100: whatever one part gains, the others give. */
export function GiveAndTake({ parts, value: given, defaultValue, onValueChange, defaultHeld, total, currency = "USD", locale = "en-US", step = 1, name, className, ...props }: GiveAndTakeProps) {
  const [own, setOwn] = React.useState(() => defaultValue ?? round(parts.map(() => 100 / parts.length), 100));
  const value = given ?? own;
  const [heldIds, setHeldIds] = React.useState(defaultHeld ?? []);
  const held = parts.map((part) => heldIds.includes(part.id));
  const [typed, setTyped] = React.useState<{ at: number; text: string }>();
  const [dragging, setDragging] = React.useState(false);
  const [stuck, setStuck] = React.useState(0);
  const [past, setPast] = React.useState<number[][]>([]);
  const row = React.useRef<HTMLDivElement>(null);
  /** Where things stood when the hand came down. Go all the way and back, and the others are as they were. */
  const start = React.useRef({ value, at: 0, scale: 1 });

  const change = (next: number[]) => {
    if (next.every((one, i) => one === value[i])) return;
    setOwn(next);
    onValueChange?.(next);
  };
  const begin = () => {
    start.current.value = value;
    setPast((all) => (all.at(-1)?.every((one, i) => one === value[i]) ? all : [...all.slice(-29), value]));
  };
  const set = (at: number, to: number, base = value) => {
    const next = give(base, at, to, held, step);
    if (next === base && to !== base[at]) setStuck((n) => n + 1);
    else change(next);
  };
  const across = () => getComputedStyle(row.current!).flexDirection === "row";

  const cents = total === undefined ? [] : round(value.map((one) => total * one), total * 100);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: cents.some((one) => one % 100) ? 2 : 0 });
  const kept = sum(value.filter((_, i) => held[i]));
  const loose = held.filter((one) => !one).length;
  const evenly = round(held.map((one, i) => (one ? value[i] : (100 - kept) / loose)), 100);
  const last = past.findLast((all) => all.some((one, i) => one !== value[i]));
  const action = "h-11 rounded-full px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 aria-disabled:opacity-45 aria-disabled:hover:text-muted-foreground";

  return (
    <div className={cn("@container/split", className)} {...props}>
      <style href="give-and-take" precedence="component">
        {CSS}
      </style>
      <div ref={row} className="flex h-120 flex-col gap-1.5 @xl/split:h-80 @xl/split:flex-row">
        {parts.map((part, i) => {
          const text = typed?.at === i ? typed.text : String(value[i]);
          // There has to be somebody on either side who can give or take.
          const movable = i > 0 && held.slice(0, i).includes(false) && held.slice(i).includes(false);
          const move = (by: number, base = value) => change(push(base, i - 1, by, held));
          return (
            <div
              key={part.id}
              role="group"
              aria-label={part.label}
              className={cn("relative basis-14 rounded-xl text-[#1c1812] [container-type:size]", !dragging && "motion-safe:transition-[flex-grow] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.25,1.25,.5,1)]")}
              style={{ flexGrow: value[i], backgroundColor: part.color ?? COLORS[i % COLORS.length] }}
            >
              <div
                className={cn(
                  "grid size-full grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-1 rounded-[inherit] pr-4 pl-1.5 has-[input:focus]:ring-3 has-[input:focus]:ring-foreground has-[input:focus]:ring-inset",
                  "@xl/split:grid-cols-[minmax(0,1fr)] @xl/split:grid-rows-[2.75rem_minmax(0,1fr)_auto] @xl/split:p-1.5 @xl/split:pb-3",
                )}
              >
                <button
                  type="button"
                  aria-pressed={held[i]}
                  aria-label={`Hold ${part.label} at ${value[i]}%`}
                  onClick={() => setHeldIds((all) => (all.includes(part.id) ? all.filter((id) => id !== part.id) : [...all, part.id]))}
                  className="group/hold grid size-11 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-current"
                >
                  <span key={stuck} className="grid size-8 place-items-center rounded-full group-hover/hold:bg-black/10 group-aria-pressed/hold:bg-[#1c1812] group-aria-pressed/hold:text-white" style={{ animation: stuck && held[i] ? "give-stuck 0.35s" : undefined }}>
                    {held[i] ? <LockIcon className="size-4" /> : <LockOpenIcon className="size-4 opacity-55 group-hover/hold:opacity-100" />}
                  </span>
                </button>
                <div className="min-w-0 @xl/split:order-3 @xl/split:px-2 @max-[6.75rem]:rotate-180 @max-[6.75rem]:self-end @max-[6.75rem]:[writing-mode:vertical-rl]">
                  <p className="truncate font-medium">{part.label}</p>
                  {total !== undefined && <p className="truncate text-sm">{money.format(cents[i] / 100)}</p>}
                </div>
                <label className="flex cursor-text items-start text-[clamp(1.375rem,min(38cqw,46cqh),6.5rem)] leading-none font-semibold tracking-tight @xl/split:order-2 @xl/split:self-end @xl/split:px-2">
                  <span className="relative">
                    <span aria-hidden className="invisible">
                      {text || "0"}
                    </span>
                    <input
                      role="spinbutton"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`${part.label}, percent`}
                      aria-valuenow={value[i]}
                      aria-valuemin={0}
                      aria-valuemax={100 - kept + (held[i] ? value[i] : 0)}
                      value={text}
                      onFocus={(event) => {
                        begin();
                        event.currentTarget.select();
                      }}
                      onChange={(event) => {
                        const digits = event.target.value.replace(/\D/g, "").slice(0, 3);
                        setTyped({ at: i, text: digits });
                        if (digits) set(i, Number(digits), start.current.value);
                      }}
                      onKeyDown={(event) => {
                        const by = { ArrowUp: step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[event.key];
                        if (event.key === "Enter") setTyped(undefined);
                        if (!by) return;
                        event.preventDefault();
                        setTyped(undefined);
                        set(i, value[i] + by);
                      }}
                      onBlur={() => setTyped(undefined)}
                      className="absolute inset-0 w-full bg-transparent p-0 outline-none selection:bg-black/15"
                    />
                  </span>
                  <span aria-hidden className="pt-[0.12em] pl-[0.06em] text-[0.45em]">
                    %
                  </span>
                </label>
                {name && <input type="hidden" name={`${name}.${part.id}`} value={value[i]} />}
              </div>
              {movable && (
                <span
                  role="separator"
                  tabIndex={0}
                  aria-label={`Between ${parts[i - 1].label} and ${part.label}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={sum(value.slice(0, i))}
                  aria-valuetext={`${parts[i - 1].label} ${value[i - 1]}%, ${part.label} ${value[i]}%`}
                  onFocus={(event) => event.currentTarget.setAttribute("aria-orientation", across() ? "vertical" : "horizontal")}
                  onPointerDown={(event) => {
                    if (event.button) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    const [box, wide] = [row.current!, across()];
                    const taken = [...box.children].reduce((all, one) => all + parseFloat(getComputedStyle(one).flexBasis), 0) + parseFloat(getComputedStyle(box).rowGap) * (parts.length - 1);
                    begin();
                    start.current.at = wide ? event.clientX : event.clientY;
                    start.current.scale = 100 / ((wide ? box.clientWidth : box.clientHeight) - taken);
                    setDragging(true);
                  }}
                  onPointerMove={(event) => {
                    if (!dragging || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                    const { value: base, at, scale } = start.current;
                    move(Math.round((((across() ? event.clientX : event.clientY) - at) * scale) / step) * step, base);
                  }}
                  onLostPointerCapture={() => setDragging(false)}
                  onKeyDown={(event) => {
                    const by = { ArrowRight: step, ArrowDown: step, ArrowLeft: -step, ArrowUp: -step, PageDown: step * 10, PageUp: -step * 10 }[event.key];
                    if (!by) return;
                    event.preventDefault();
                    begin();
                    move(by);
                  }}
                  className="group/edge absolute inset-x-1/3 -top-0.75 z-1 grid h-11 -translate-y-1/2 cursor-ns-resize touch-none place-items-center outline-none @xl/split:inset-x-auto @xl/split:inset-y-0 @xl/split:top-0 @xl/split:-left-0.75 @xl/split:h-auto @xl/split:w-6 @xl/split:-translate-x-1/2 @xl/split:translate-y-0 @xl/split:cursor-ew-resize"
                >
                  <span className="h-1.5 w-9 rounded-full bg-foreground ring-4 ring-background group-focus-visible/edge:ring-ring @xl/split:h-9 @xl/split:w-1.5 motion-safe:transition-[scale] motion-safe:duration-200 group-hover/edge:scale-115" />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 -ml-3 flex">
        <button type="button" aria-disabled={evenly.every((one, i) => one === value[i])} onClick={() => (begin(), change(evenly))} className={action}>
          Split evenly
        </button>
        <button type="button" aria-disabled={!last} onClick={() => last && (setPast((all) => all.slice(0, all.lastIndexOf(last))), change(last))} className={action}>
          Undo
        </button>
      </div>
      <p role="status" className="sr-only">
        {stuck > 0 && "Every other part is held. Let go of one first."}
      </p>
    </div>
  );
}
