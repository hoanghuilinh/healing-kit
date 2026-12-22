"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface StayRange {
  from: Date;
  to: Date;
}

export interface StayPickerProps extends Omit<React.ComponentProps<"div">, "value" | "defaultValue" | "onChange"> {
  value?: StayRange | null;
  defaultValue?: StayRange | null;
  onChange?: (range: StayRange | null) => void;
  /** The month to open on. Default is the month of the range, or this month. */
  defaultMonth?: Date;
  /** Months side by side when there is room. A narrow space always shows one. */
  months?: 1 | 2;
  /** Days nobody can pick. A range never runs across one. */
  blocked?: (day: Date) => boolean;
  /** A few characters under each day, such as a price. */
  note?: (day: Date) => string | undefined;
  /** Shortest stay. Use 0 to allow a single day. */
  atLeast?: number;
  /** First day of the week, 0 for Sunday. */
  weekStart?: number;
  locale?: string;
  /** What a stay is counted in, one and many. */
  unit?: [string, string];
}

const day = (year: number, month: number, date: number) => new Date(year, month, date);
const add = (from: Date, days: number) => day(from.getFullYear(), from.getMonth(), from.getDate() + days);
const between = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / 864e5);
const same = (a?: Date | null, b?: Date | null) => !!a && !!b && a.toDateString() === b.toDateString();
const id = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
const parse = (text: string) => day(...(text.split("-").map(Number) as [number, number, number]));

const never = () => () => {};
const now = () => new Date().toDateString();

/** A date range you draw with one stroke. Drag across the days, or drag either end to change your mind. */
export function StayPicker({
  ref,
  value: controlled,
  defaultValue = null,
  onChange,
  defaultMonth,
  months = 2,
  blocked,
  note,
  atLeast = 1,
  weekStart = 1,
  locale = "en-US",
  unit = ["night", "nights"],
  className,
  ...props
}: StayPickerProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [inner, setInner] = React.useState(defaultValue);
  const value = controlled === undefined ? inner : controlled;
  // The server cannot know what day it is for the reader, so today is marked after the page loads.
  const today = React.useSyncExternalStore(never, now, () => null);
  const [shown, setShown] = React.useState(defaultMonth ?? value?.from ?? null);
  const month = shown ?? (today ? new Date(today) : null);
  const first = month && day(month.getFullYear(), month.getMonth(), 1);

  /** The end that stays put, and the end that follows the pointer. */
  const [draft, setDraft] = React.useState<{ fixed: Date; loose: Date } | null>(null);
  const [drawing, setDrawing] = React.useState(false);
  const press = React.useRef<{ start: Date; moved: boolean; fresh: boolean } | null>(null);
  const [way, setWay] = React.useState(0);
  const [focus, setFocus] = React.useState<Date | null>(null);
  const jump = React.useRef(false);

  const range = draft ? (draft.fixed <= draft.loose ? { from: draft.fixed, to: draft.loose } : { from: draft.loose, to: draft.fixed }) : value;

  /** As far as the range can go toward a day before something is in the way. */
  const reach = (from: Date, to: Date) => {
    const step = to > from ? 1 : -1;
    let at = from;
    while (!same(at, to) && !blocked?.(add(at, step))) at = add(at, step);
    return at;
  };
  const commit = (fixed: Date, loose: Date) => {
    if (Math.abs(between(fixed, loose)) < atLeast) return setDraft({ fixed, loose });
    const next = fixed <= loose ? { from: fixed, to: loose } : { from: loose, to: fixed };
    setDraft(null);
    setInner(next);
    onChange?.(next);
  };
  const pick = (date: Date) => {
    if (blocked?.(date)) return;
    if (draft) commit(draft.fixed, reach(draft.fixed, date));
    else setDraft({ fixed: date, loose: date });
  };
  const clear = () => {
    setDraft(null);
    setInner(null);
    onChange?.(null);
  };
  const turn = (by: number, base = first) => {
    if (!base) return;
    setWay(by);
    setShown(day(base.getFullYear(), base.getMonth() + by, 1));
  };

  const dayAt = (event: React.PointerEvent) => {
    const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-day]");
    return cell && root.current?.contains(cell) ? parse(cell.dataset.day!) : null;
  };
  const down = (event: React.PointerEvent) => {
    const date = dayAt(event);
    if (!date || event.button !== 0 || blocked?.(date)) return;
    const end = !draft && value ? (same(date, value.from) ? value.to : same(date, value.to) ? value.from : null) : null;
    // A finger scrolls the page unless it starts on one of the two ends.
    if (event.pointerType === "touch" && !end) return;
    press.current = { start: date, moved: false, fresh: !draft && !end };
    setDrawing(true);
    if (end) setDraft({ fixed: end, loose: date });
    else if (!draft) setDraft({ fixed: date, loose: date });
    else setDraft({ fixed: draft.fixed, loose: reach(draft.fixed, date) });
    if (event.pointerType === "touch") (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  };
  const move = (event: React.PointerEvent) => {
    if (!draft || (event.pointerType === "touch" && !press.current)) return;
    const date = dayAt(event);
    if (!date) return;
    if (press.current && !same(date, press.current.start)) press.current.moved = true;
    const loose = reach(draft.fixed, date);
    if (!same(loose, draft.loose)) setDraft({ ...draft, loose });
  };
  const up = React.useEffectEvent(() => {
    const was = press.current;
    if (!was || !draft) return;
    press.current = null;
    setDrawing(false);
    if (was.moved) commit(draft.fixed, draft.loose);
    // A press without a drag on a fresh day, or on an end, starts a new range from there.
    else if (was.fresh || same(was.start, value?.from) || same(was.start, value?.to)) setDraft({ fixed: was.start, loose: was.start });
    else commit(draft.fixed, draft.loose);
  });
  React.useEffect(() => {
    if (!drawing) return;
    const finish = () => up();
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [drawing]);

  // After a key press the focus follows, also into a month that was not on screen.
  React.useEffect(() => {
    if (!jump.current || !focus) return;
    jump.current = false;
    const cells = root.current?.querySelectorAll<HTMLElement>(`[data-day="${id(focus)}"]`);
    [...(cells ?? [])].find((cell) => cell.checkVisibility())?.focus();
  }, [focus, shown]);

  const keys = (event: React.KeyboardEvent) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-day]");
    if (event.key === "Escape" && draft) {
      event.preventDefault();
      event.stopPropagation();
      return setDraft(null);
    }
    if (!cell || !first) return;
    const at = parse(cell.dataset.day!);
    const column = (at.getDay() - weekStart + 7) % 7;
    const monthOn = (by: number) => {
      const last = day(at.getFullYear(), at.getMonth() + by + 1, 0).getDate();
      return day(at.getFullYear(), at.getMonth() + by, Math.min(at.getDate(), last));
    };
    const steps: Record<string, () => Date> = { ArrowLeft: () => add(at, -1), ArrowRight: () => add(at, 1), ArrowUp: () => add(at, -7), ArrowDown: () => add(at, 7), Home: () => add(at, -column), End: () => add(at, 6 - column), PageUp: () => monthOn(-1), PageDown: () => monthOn(1) };
    const to = steps[event.key]?.();
    if (!to) return;
    event.preventDefault();
    jump.current = true;
    setFocus(to);
    if (draft) setDraft({ ...draft, loose: reach(draft.fixed, to) });
    const visible = [...root.current!.querySelectorAll<HTMLElement>(`[data-day="${id(to)}"]`)].some((other) => other.checkVisibility());
    if (!visible) {
      setWay(to > at ? 1 : -1);
      setShown(day(to.getFullYear(), to.getMonth(), 1));
    }
  };

  const long = new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric" });
  const full = new Intl.DateTimeFormat(locale, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const length = range ? between(range.from, range.to) : 0;
  const waiting = !!draft && length < Math.max(1, atLeast);
  const grids = first ? Array.from({ length: months }, (_, i) => day(first.getFullYear(), first.getMonth() + i, 1)) : [day(2027, 0, 1)];
  const inView = (date?: Date | null) => !!date && grids.some((grid) => grid.getMonth() === date.getMonth() && grid.getFullYear() === date.getFullYear());
  const entry = inView(focus) ? focus! : inView(range?.from) ? range!.from : today && inView(new Date(today)) ? new Date(today) : grids[0];

  return (
    <div ref={root} className={cn("@container/stay w-full select-none", !first && "invisible", className)} {...props}>
      <div className={cn("relative grid gap-x-10", months === 2 && "@xl/stay:grid-cols-2")} onPointerDown={down} onPointerMove={move} onPointerLeave={() => !drawing && draft && setDraft({ ...draft, loose: draft.fixed })} onKeyDown={keys}>
        {grids.map((grid, i) => (
          <Month
            key={`${id(grid)}`}
            {...{ grid, range, today, blocked, note, locale, weekStart, full, entry, way }}
            pending={waiting}
            hidden={i > 0}
            onPick={pick}
            onFocusDay={setFocus}
          />
        ))}
        {[-1, 1].map((by) => (
          <button
            key={by}
            type="button"
            aria-label={by < 0 ? "Month before" : "Month after"}
            onClick={() => turn(by)}
            className={cn("absolute top-0 grid size-11 place-items-center rounded-full outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50", by < 0 ? "left-0" : "right-0")}
          >
            {by < 0 ? <ChevronLeftIcon size={18} /> : <ChevronRightIcon size={18} />}
          </button>
        ))}
      </div>
      <div className="mt-3 flex min-h-11 items-center justify-between gap-4 text-sm">
        <p aria-live="polite">
          {!range ? (
            <span className="text-muted-foreground">Pick the first day</span>
          ) : waiting ? (
            <>
              <span className="font-medium">{long.format(draft!.fixed)}</span> <span className="text-muted-foreground">until when?</span>
            </>
          ) : (
            <>
              <span className="font-medium tabular-nums">
                {length} {length === 1 ? unit[0] : unit[1]}
              </span>{" "}
              <span className="text-muted-foreground">
                {long.format(range.from)} – {long.format(range.to)}
              </span>
            </>
          )}
        </p>
        {range && (
          <button type="button" onClick={clear} className="-mr-3 h-11 shrink-0 rounded-full px-3 font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

interface MonthProps extends Pick<StayPickerProps, "blocked" | "note"> {
  grid: Date;
  range: StayRange | null;
  today: string | null;
  locale: string;
  weekStart: number;
  full: Intl.DateTimeFormat;
  entry: Date;
  way: number;
  pending: boolean;
  hidden: boolean;
  onPick: (day: Date) => void;
  onFocusDay: (day: Date) => void;
}

function Month({ grid, range, today, blocked, note, locale, weekStart, full, entry, way, pending, hidden, onPick, onFocusDay }: MonthProps) {
  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(grid);
  const week = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const weekLong = new Intl.DateTimeFormat(locale, { weekday: "long" });
  const lead = (grid.getDay() - weekStart + 7) % 7;
  const count = day(grid.getFullYear(), grid.getMonth() + 1, 0).getDate();
  // Always six rows, so turning the page never makes the layout jump.
  const rows = Array.from({ length: 6 }, (_, r) => Array.from({ length: 7 }, (_, c) => (r * 7 + c >= lead && r * 7 + c < lead + count ? add(grid, r * 7 + c - lead) : null)));

  return (
    <div className={cn("overflow-hidden", hidden && "hidden @xl/stay:block")}>
      <p className="grid h-11 place-items-center font-semibold" aria-live={hidden ? undefined : "polite"}>
        {title}
      </p>
      <div
        role="grid"
        aria-label={title}
        style={{ "--from": `${way * 28}px` } as React.CSSProperties}
        className="mt-1 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none starting:translate-x-(--from) starting:opacity-0"
      >
        <div role="row" className="grid grid-cols-7">
          {Array.from({ length: 7 }, (_, c) => (
            <span key={c} role="columnheader" aria-label={weekLong.format(day(2023, 0, 1 + weekStart + c))} className="grid h-8 place-items-center text-xs text-muted-foreground">
              {week.format(day(2023, 0, 1 + weekStart + c))}
            </span>
          ))}
        </div>
        {rows.map((row, r) => {
          const inside = row.map((date) => !!date && !!range && date >= range.from && date <= range.to);
          const start = inside.indexOf(true);
          const stop = inside.lastIndexOf(true);
          return (
            <div key={r} role="row" className="relative isolate my-0.5 grid h-12 grid-cols-7">
              {start >= 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-0 -z-10 bg-accent transition-[left,right] duration-150 ease-out motion-reduce:transition-none",
                    same(row[start], range!.from) ? "rounded-l-2xl" : "rounded-l-md",
                    same(row[stop], range!.to) ? "rounded-r-2xl" : "rounded-r-md",
                  )}
                  style={{ left: `${(start / 7) * 100}%`, right: `${((6 - stop) / 7) * 100}%` }}
                />
              )}
              {row.map((date, c) => {
                if (!date) return <span key={c} role="gridcell" />;
                const off = !!blocked?.(date);
                const end = same(date, range?.from) || same(date, range?.to);
                const text = note?.(date);
                return (
                  <span key={c} role="gridcell" aria-selected={inside[c]} className="grid">
                    <button
                      type="button"
                      data-day={id(date)}
                      tabIndex={same(date, entry) ? 0 : -1}
                      aria-disabled={off || undefined}
                      aria-current={date.toDateString() === today ? "date" : undefined}
                      onFocus={() => onFocusDay(date)}
                      // Pointers are handled by the grid. This is for keys, screen readers and taps.
                      onClick={(event) => (event.detail === 0 || (event.nativeEvent as PointerEvent).pointerType === "touch") && onPick(date)}
                      className={cn(
                        "relative flex flex-col items-center justify-center rounded-2xl text-sm leading-tight tabular-nums outline-none focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50",
                        off ? "cursor-not-allowed text-muted-foreground line-through" : !end && "hover:bg-foreground/8",
                        end && "cursor-grab touch-none bg-primary font-semibold text-primary-foreground active:cursor-grabbing",
                        end && pending && "ring-3 ring-ring/40",
                        date.toDateString() === today && "after:absolute after:bottom-1 after:size-1 after:rounded-full after:bg-current",
                      )}
                    >
                      <span className="sr-only">{`${full.format(date)}${off ? ", not free" : text ? `, ${text}` : ""}`}</span>
                      <span aria-hidden>{date.getDate()}</span>
                      {text && !off && <span aria-hidden className={cn("text-[0.6875rem] font-normal", end ? "text-primary-foreground" : inside[c] ? "text-foreground/75" : "text-muted-foreground")}>{text}</span>}
                    </button>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
