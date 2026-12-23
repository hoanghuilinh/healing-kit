"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FreeTime {
  /** The `id` of a day. */
  day: string;
  /** Hours of the day: 9 is 9 AM, 13.5 is half past one. */
  from: number;
  to: number;
}

export interface MeetingSlot extends FreeTime {
  /** Everybody who can make it, you included. */
  who: string[];
}

export interface AnyTimeButMondayProps extends Omit<React.ComponentProps<"section">, "defaultValue"> {
  days: { id: string; label: string; short?: string }[];
  /** The others, and when they can. */
  people: { name: string; color?: string; free: FreeTime[] }[];
  /** When you can. */
  value?: FreeTime[];
  defaultValue?: FreeTime[];
  onValueChange?: (value: FreeTime[]) => void;
  /** Hours the meeting takes. */
  length?: number;
  /** The part of the day worth asking about, in hours. */
  from?: number;
  to?: number;
  onPick?: (slot: MeetingSlot) => void;
  you?: string;
  locale?: string;
}

const STEP = 0.5;
const COLORS = ["#e0785c", "#2f9183", "#d29b33", "#5d82c9", "#b2608f", "#7d8a4a"];

const listed = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** Paint when you can make it, and the hours that suit everybody come forward. */
export function AnyTimeButMonday({ days, people, value, defaultValue, onValueChange, length = 1, from = 9, to = 18, onPick, you = "You", locale = "en-US", className, ...props }: AnyTimeButMondayProps) {
  const name = React.useId();
  const rows = Math.round((to - from) / STEP);
  const long = Math.max(1, Math.round(length / STEP));
  const [own, setOwn] = React.useState(defaultValue ?? []);
  const mine = value ?? own;
  const [chosen, setChosen] = React.useState<string>();
  const [active, setActive] = React.useState<[number, number]>([0, 0]);
  const [look, setLook] = React.useState<[number, number]>();
  const [person, setPerson] = React.useState<string>();
  const board = React.useRef<HTMLDivElement>(null);
  /** The brush while it is down: where it started, what it does, and what was there before. */
  const brush = React.useRef<{ day: number; row: number; on: boolean; was: boolean[][] }>(null);

  const cells = (free: FreeTime[]) => days.map((day) => Array.from({ length: rows }, (_, i) => free.some((one) => one.day === day.id && from + i * STEP >= one.from && from + i * STEP < one.to)));
  const spans = (all: boolean[][]) =>
    all.flatMap((column, d) =>
      column.flatMap((on, i) => {
        if (!on || column[i - 1]) return [];
        const end = column.indexOf(false, i);
        return [{ day: days[d].id, from: from + i * STEP, to: from + (end < 0 ? rows : end) * STEP }];
      }),
    );
  const painted = cells(mine);
  const everyone = [{ name: you, color: "var(--color-foreground)", cells: painted }, ...people.map((one, i) => ({ name: one.name, color: one.color ?? COLORS[i % COLORS.length], cells: cells(one.free) }))];

  const time = (at: number) =>
    new Intl.DateTimeFormat(locale, { hour: "numeric", minute: at % 1 ? "2-digit" : undefined, timeZone: "UTC" })
      .format(Date.UTC(2000, 0, 1, 0, at * 60))
      .replace(/\s/g, " ");
  /** `10:30 to 11:30 AM`, and `11 AM to 1 PM` when noon is in between. */
  const until = (start: number, end: number) => {
    const [a, b] = [time(start), time(end)];
    const tail = b.match(/\D+$/)?.[0];
    return `${tail && a.endsWith(tail) ? a.slice(0, -tail.length) : a} to ${b}`;
  };
  const change = (next: boolean[][]) => {
    const free = spans(next);
    setOwn(free);
    onValueChange?.(free);
  };

  // Every stretch in which the same people could start, and stay to the end.
  const windows = days
    .flatMap((day, d) => {
      const found: { id: string; d: number; row: number; end: number; who: string[] }[] = [];
      for (let row = 0; row + long <= rows; row++) {
        const who = everyone.filter((one) => one.cells[d].slice(row, row + long).every(Boolean)).map((one) => one.name);
        const last = found.at(-1);
        if (last && last.end === row + long - 1 && last.who.join() === who.join()) last.end++;
        else found.push({ id: `${day.id}-${row}`, d, row, end: row + long, who });
      }
      return found;
    })
    .filter((one) => one.who.length > 1)
    .toSorted((a, b) => b.who.length - a.who.length || b.end - b.row - (a.end - a.row) || a.d - b.d);
  const best = windows.filter((one, i) => !windows.slice(0, i).some((other) => other.d === one.d && other.row < one.end && one.row < other.end)).slice(0, 3);
  const pick = best.find((one) => one.id === chosen) ?? best[0];
  const missing = (who: string[]) => everyone.map((one) => one.name).filter((one) => !who.includes(one));
  const say = (who: string[]) => {
    const out = missing(who);
    return !out.length ? "Everyone can" : out.length < 3 ? `All but ${listed(out).replace(new RegExp(`\\b${you}$`), you.toLowerCase())}` : `${who.length} of ${everyone.length} can`;
  };

  const at = (event: React.PointerEvent): [number, number] => {
    const box = board.current!.getBoundingClientRect();
    const find = (where: number, count: number) => Math.max(0, Math.min(count - 1, Math.floor(where * count)));
    return [find((event.clientX - box.left) / box.width, days.length), find((event.clientY - box.top) / box.height, rows)];
  };
  const paint = (day: number, row: number) => {
    const { on, was, ...start } = brush.current!;
    const inside = (value: number, a: number, b: number) => value >= Math.min(a, b) && value <= Math.max(a, b);
    change(was.map((column, d) => column.map((before, r) => (inside(d, start.day, day) && inside(r, start.row, row) ? on : before))));
  };
  const keys = (event: React.KeyboardEvent, day: number, row: number) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      return change(painted.map((column, d) => column.map((before, r) => (d === day && r === row ? !before : before))));
    }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step) return;
    event.preventDefault();
    const [d, r] = [Math.max(0, Math.min(days.length - 1, day + step[0])), Math.max(0, Math.min(rows - 1, row + step[1]))];
    // With shift down, the brush stays down.
    if (event.shiftKey) change(painted.map((column, i) => column.map((before, j) => (i === d && j === r ? painted[day][row] : before))));
    setActive([d, r]);
    board.current?.querySelector<HTMLElement>(`[data-cell="${d}-${r}"]`)?.focus();
  };

  const here = look && everyone.filter((one) => one.cells[look[0]][look[1]]).map((one) => one.name);
  const marks = Array.from({ length: Math.floor((to - from) / 1) + 1 }, (_, i) => from + i);
  const place = (row: number) => `${(row / rows) * 100}%`;

  return (
    <section className={cn("@container", className)} {...props}>
      <div className="grid gap-x-10 gap-y-6 @3xl:grid-cols-[minmax(0,1fr)_14.5rem]">
        <div className="min-w-0">
          <div className="grid grid-cols-[3rem_minmax(0,1fr)]">
            <span />
            <div aria-hidden className="grid pb-2 text-center text-sm font-medium" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
              {days.map((day) => (
                <span key={day.id} className="truncate">
                  <span className="hidden @2xl:inline">{day.label}</span>
                  <span className="@2xl:hidden">{day.short ?? day.label.slice(0, 3)}</span>
                </span>
              ))}
            </div>
            <div aria-hidden className="relative text-xs text-muted-foreground">
              {marks.map((mark, i) => (
                <span key={mark} className={cn("absolute left-0 -translate-y-1/2 whitespace-nowrap", i % 2 && "hidden @2xl:inline")} style={{ top: place((mark - from) / STEP) }}>
                  {time(mark)}
                </span>
              ))}
            </div>
            <div className="relative h-[calc(var(--rows)*1.25rem)]" style={{ "--rows": rows } as React.CSSProperties}>
              {marks.map((mark) => (
                <span key={mark} aria-hidden className="absolute inset-x-0 h-px bg-border" style={{ top: place((mark - from) / STEP) }} />
              ))}
              {/* The time that is picked, across the whole day. It slides over when another one is better. */}
              {pick && (
                <span
                  aria-hidden
                  className={cn("absolute rounded-xl border-2 motion-safe:transition-[left,top,height] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.3,1.2,.4,1)]", missing(pick.who).length ? "border-dashed border-foreground/50" : "border-foreground bg-foreground/7")}
                  style={{ left: `${(pick.d / days.length) * 100}%`, width: `${100 / days.length}%`, top: place(pick.row), height: place(pick.end - pick.row) }}
                />
              )}
              <div aria-hidden className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
                {days.map((day, d) => (
                  <div key={day.id} className="grid gap-x-0.5 px-1.5 @2xl:gap-x-1 @2xl:px-2.5" style={{ gridTemplateColumns: `minmax(0, 2.2fr) repeat(${people.length}, minmax(0, 1fr))` }}>
                    {everyone.map((one, i) => (
                      <span key={one.name} className={cn("relative transition-opacity duration-200", person && person !== one.name && "opacity-15", !i && "rounded-lg bg-foreground/5")}>
                        {spans(one.cells)
                          .filter((span) => span.day === days[d].id)
                          .map((span) => {
                            const [top, end] = [(span.from - from) / STEP, (span.to - from) / STEP];
                            // Inside the picked time the colors are at full strength.
                            const [a, b] = pick?.d === d ? [Math.max(top, pick.row), Math.min(end, pick.end)] : [0, 0];
                            return (
                              <span key={span.from}>
                                <span className="absolute inset-x-0 rounded-md border-y-2 border-transparent bg-clip-padding opacity-45" style={{ top: place(top), height: place(end - top), backgroundColor: one.color }} />
                                {b > a && <span className="absolute inset-x-0 rounded-md border-y-2 border-transparent bg-clip-padding motion-safe:transition-opacity motion-safe:duration-500 motion-safe:starting:opacity-0" style={{ top: place(a), height: place(b - a), backgroundColor: one.color }} />}
                              </span>
                            );
                          })}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
              <div
                ref={board}
                role="grid"
                aria-multiselectable
                aria-label="When you can"
                className="absolute inset-0 grid cursor-pointer touch-none select-none"
                style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
                onPointerDown={(event) => {
                  if (event.button) return;
                  const [day, row] = at(event);
                  event.currentTarget.setPointerCapture(event.pointerId);
                  brush.current = { day, row, on: !painted[day][row], was: painted };
                  setActive([day, row]);
                  paint(day, row);
                }}
                onPointerMove={(event) => {
                  const [day, row] = at(event);
                  if (look?.[0] !== day || look[1] !== row) {
                    setLook([day, row]);
                    if (brush.current) paint(day, row);
                  }
                }}
                onLostPointerCapture={() => (brush.current = null)}
                onPointerLeave={() => setLook(undefined)}
              >
                {Array.from({ length: rows }, (_, row) => (
                  <div key={row} role="row" className="contents">
                    {days.map((day, d) => {
                      const can = everyone.slice(1).filter((one) => one.cells[d][row]);
                      return (
                        <div
                          key={day.id}
                          role="gridcell"
                          data-cell={`${d}-${row}`}
                          tabIndex={active[0] === d && active[1] === row ? 0 : -1}
                          aria-selected={painted[d][row]}
                          aria-label={`${day.label}, ${time(from + row * STEP)}, ${can.length ? `${listed(can.map((one) => one.name))} can` : "nobody else can"}`}
                          onKeyDown={(event) => keys(event, d, row)}
                          className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring"
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p aria-hidden className="mt-3 h-5 truncate pl-12 text-sm text-muted-foreground">
            {look && here ? `${days[look[0]].label} at ${time(from + look[1] * STEP)}: ${here.length ? listed(here) : "nobody"}` : "Drag down a day to paint when you can."}
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 @3xl:grid" onPointerLeave={() => setPerson(undefined)}>
            {everyone.map((one) => (
              <li key={one.name} onPointerEnter={() => setPerson(one.name)} className="flex min-h-7 items-center gap-2.5 font-medium">
                <span aria-hidden className="h-4 w-2 rounded-full" style={{ backgroundColor: one.color }} />
                {one.name}
              </li>
            ))}
          </ul>
          <fieldset className="min-w-0">
            <legend className="text-sm text-muted-foreground">{best.length ? "What suits you all" : "Nothing yet that suits two of you"}</legend>
            <div className="mt-2 -ml-3 grid gap-1">
              {best.map((one) => (
                <label key={one.id} className="cursor-pointer rounded-xl px-3 py-2 hover:bg-muted/60 has-checked:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/60">
                  <input
                    type="radio"
                    name={name}
                    checked={one === pick}
                    onChange={() => {
                      setChosen(one.id);
                      onPick?.({ day: days[one.d].id, from: from + one.row * STEP, to: from + one.end * STEP, who: one.who });
                    }}
                    className="sr-only"
                  />
                  <span className="block font-semibold">
                    {days[one.d].label}, {until(from + one.row * STEP, from + one.end * STEP)}
                  </span>
                  <span className="block text-sm text-foreground/75">{say(one.who)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>
    </section>
  );
}
