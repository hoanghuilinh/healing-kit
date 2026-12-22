"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface WeekGridEvent {
  id: string;
  title: string;
  /** Position in `days`, from 0. */
  day: number;
  /** Minutes since midnight. */
  start: number;
  end: number;
  /** Any CSS color. It is mixed softly into the card. */
  color?: string;
}

export interface WeekGridProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  days: { label: string; date?: string }[];
  events?: WeekGridEvent[];
  defaultEvents?: WeekGridEvent[];
  onEventsChange?: (events: WeekGridEvent[]) => void;
  /** First and last hour on the grid. */
  from?: number;
  to?: number;
  /** Everything snaps to this many minutes. */
  step?: number;
  /** Height of an hour, in pixels. */
  hour?: number;
  /** Position in `days` that is today. */
  today?: number;
  /** Minutes since midnight. Draws the line for now. */
  now?: number;
}

const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

/** Events that overlap stand side by side. Returns the place and the number of places for each. */
function sort(events: WeekGridEvent[]) {
  const spots = new Map<string, { at: number; of: number }>();
  let group: WeekGridEvent[] = [];
  let until = -1;
  const close = () => {
    const ends: number[] = [];
    group.forEach((event) => {
      const free = ends.findIndex((end) => end <= event.start);
      const at = free < 0 ? ends.length : free;
      ends[at] = event.end;
      spots.set(event.id, { at, of: 0 });
    });
    group.forEach((event) => (spots.get(event.id)!.of = ends.length));
    group = [];
  };
  [...events]
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .forEach((event) => {
      if (event.start >= until) close();
      group.push(event);
      until = Math.max(until, event.end);
    });
  close();
  return spots;
}

/** A week you can write on. Drag an empty spot to add, drag a card to move it, pull its bottom edge to make it longer. */
export function WeekGrid({ days, events: controlled, defaultEvents = [], onEventsChange, from = 8, to = 19, step = 15, hour = 52, today, now, className, ...props }: WeekGridProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultEvents);
  const events = controlled ?? inner;
  const [day, setDay] = React.useState(today ?? 0);
  const [drag, setDrag] = React.useState<{ mode: "add" | "move" | "size"; event: WeekGridEvent; grab: number; x: number; y: number; moved: boolean } | null>(null);
  const [naming, setNaming] = React.useState<string | null>(null);
  const [said, setSaid] = React.useState("");
  const grid = React.useRef<HTMLDivElement>(null);
  const next = React.useRef(0);
  const follow = React.useRef<string | null>(null);

  // A card that changes day is drawn again in another column. Focus goes along.
  React.useLayoutEffect(() => {
    if (!follow.current) return;
    grid.current!.querySelector<HTMLElement>(`[data-event="${CSS.escape(follow.current)}"]`)?.focus();
    follow.current = null;
  });

  const [top, bottom] = [from * 60, to * 60];
  const snap = (minutes: number) => Math.round(minutes / step) * step;
  const save = (list: WeekGridEvent[]) => {
    setInner(list);
    onEventsChange?.(list);
  };
  const tell = (event: WeekGridEvent) => setSaid(`${event.title || "New event"}, ${days[event.day].label} ${clock(event.start)} to ${clock(event.end)}`);
  const put = (event: WeekGridEvent) => save(events.some((one) => one.id === event.id) ? events.map((one) => (one.id === event.id ? event : one)) : [...events, event]);

  /** Day and minute under the pointer. */
  const find = (x: number, y: number) => {
    const columns = [...grid.current!.querySelectorAll<HTMLElement>("[data-day]")].filter((column) => column.offsetWidth);
    const column = columns.find((one) => x < one.getBoundingClientRect().right) ?? columns.at(-1)!;
    return { day: Number(column.dataset.day), minute: top + ((y - column.getBoundingClientRect().top) / hour) * 60 };
  };
  const place = (event: WeekGridEvent) => {
    const long = event.end - event.start;
    const start = Math.min(bottom - long, Math.max(top, event.start));
    return { ...event, start, end: start + long, day: Math.min(days.length - 1, Math.max(0, event.day)) };
  };

  const down = (event: React.PointerEvent, mode: "add" | "move" | "size", card?: WeekGridEvent) => {
    if (event.button !== 0 || naming) return;
    event.stopPropagation();
    const spot = find(event.clientX, event.clientY);
    const start = Math.min(bottom - step, Math.max(top, Math.floor(spot.minute / step) * step));
    const target = card ?? { id: `${id}${next.current++}`, title: "", day: spot.day, start, end: start + step };
    // A finger on an empty spot is scrolling. It adds with a tap instead.
    if (mode !== "add" || event.pointerType === "mouse") grid.current!.setPointerCapture(event.pointerId);
    setDrag({ mode, event: target, grab: spot.minute - target.start, x: event.clientX, y: event.clientY, moved: false });
  };
  const move = (event: React.PointerEvent) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return;
    if (drag.mode === "add" && event.pointerType !== "mouse") return setDrag(null);
    const spot = find(event.clientX, event.clientY);
    const old = drag.event;
    let card = old;
    if (drag.mode === "move") {
      const start = snap(spot.minute - drag.grab);
      card = place({ ...old, day: spot.day, start, end: start + old.end - old.start });
    } else {
      card = { ...old, end: Math.min(bottom, Math.max(old.start + step, drag.mode === "add" ? Math.ceil(spot.minute / step) * step : snap(spot.minute))) };
    }
    setDrag({ ...drag, event: card, moved: true });
  };
  const up = () => {
    if (!drag) return;
    const { event, mode, moved } = drag;
    setDrag(null);
    if (mode === "add") {
      put(moved ? event : place({ ...event, end: Math.min(bottom, event.start + 60) }));
      return setNaming(event.id);
    }
    if (!moved) return;
    put(event);
    tell(event);
  };

  const key = (press: React.KeyboardEvent, card: WeekGridEvent) => {
    if (press.target !== press.currentTarget) return;
    const by = { ArrowUp: -step, ArrowDown: step }[press.key];
    const side = { ArrowLeft: -1, ArrowRight: 1 }[press.key];
    let result = card;
    if (press.key === "Enter" || press.key === "F2") {
      press.preventDefault();
      return setNaming(card.id);
    }
    if (press.key === "Delete" || press.key === "Backspace") {
      save(events.filter((one) => one.id !== card.id));
      setSaid(`${card.title} removed`);
      return grid.current!.focus();
    }
    if (by && press.shiftKey) result = { ...card, end: Math.min(bottom, Math.max(card.start + step, card.end + by)) };
    else if (by) result = place({ ...card, start: card.start + by, end: card.end + by });
    else if (side) result = place({ ...card, day: card.day + side });
    else return;
    press.preventDefault();
    if (side) {
      setDay(result.day);
      follow.current = card.id;
    }
    put(result);
    tell(result);
  };
  const name = (card: WeekGridEvent, title: string) => {
    setNaming(null);
    if (title.trim()) put({ ...card, title: title.trim() });
    else if (!card.title) save(events.filter((one) => one.id !== card.id));
    grid.current!.querySelector<HTMLElement>(`[data-event="${CSS.escape(card.id)}"]`)?.focus();
  };

  const shown = drag ? (drag.mode === "add" ? (drag.moved ? [...events, drag.event] : events) : events.map((one) => (one.id === drag.event.id ? drag.event : one))) : events;
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

  return (
    <div className={cn("@container w-full overflow-hidden rounded-2xl border bg-card text-card-foreground", className)} {...props}>
      <div className="flex border-b pl-12 @max-2xl:pl-0">
        {days.map((one, i) => (
          <div key={i} className="min-w-0 flex-1">
            <button type="button" aria-pressed={day === i} onClick={() => setDay(i)} className={cn("hidden h-14 w-full flex-col items-center justify-center text-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground @max-2xl:flex", focus)}>
              <span>{one.label.slice(0, 3)}</span>
              <span className="font-semibold tabular-nums">{one.date}</span>
            </button>
            <p className="px-3 py-3 @max-2xl:hidden">
              <span className="text-sm text-muted-foreground">{one.label}</span>
              <span className={cn("ml-1.5 text-sm font-semibold tabular-nums", today === i && "rounded-full bg-primary px-2 py-0.5 text-primary-foreground")}>{one.date}</span>
            </p>
          </div>
        ))}
      </div>
      <div
        ref={grid}
        tabIndex={-1}
        className="relative flex outline-none select-none"
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => setDrag(null)}
        style={{ height: (to - from) * hour + 20, "--hour": `${hour}px` } as React.CSSProperties}
      >
        <div aria-hidden className="relative mt-2.5 w-12 shrink-0">
          {hours.map((one, i) => (
            <span key={one} className="absolute right-2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums" style={{ top: i * hour }}>
              {one}:00
            </span>
          ))}
        </div>
        {days.map((one, i) => {
          const list = shown.filter((event) => event.day === i);
          const spots = sort(list);
          return (
            <div
              key={i}
              data-day={i}
              data-on={day === i || undefined}
              role="group"
              aria-label={[one.label, one.date].filter(Boolean).join(" ")}
              onPointerDown={(event) => down(event, "add")}
              className="relative mt-2.5 mb-2.5 min-w-0 flex-1 cursor-cell border-l bg-[linear-gradient(var(--border)_1px,transparent_1px)] bg-size-[100%_var(--hour)] @max-2xl:not-data-on:hidden"
            >
              {today === i && now !== undefined && now >= top && now <= bottom && (
                <span aria-hidden className="pointer-events-none absolute inset-x-0 h-0.5 bg-destructive before:absolute before:-top-[3px] before:-left-1 before:size-2 before:rounded-full before:bg-destructive" style={{ top: ((now - top) / 60) * hour }} />
              )}
              {list.map((event) => {
                const spot = spots.get(event.id)!;
                const held = drag?.event.id === event.id && drag.moved;
                const tall = ((event.end - event.start) / 60) * hour;
                return (
                  <div
                    key={event.id}
                    data-event={event.id}
                    role="button"
                    tabIndex={0}
                    aria-roledescription="event"
                    aria-describedby={`${id}how`}
                    onPointerDown={(press) => down(press, "move", event)}
                    onDoubleClick={() => setNaming(event.id)}
                    onKeyDown={(press) => key(press, event)}
                    className={cn(
                      "group/event @container/event absolute touch-none overflow-hidden rounded-lg text-left text-sm leading-tight shadow-[0_0_0_1.5px_var(--card)] transition-[top,left,width,height,box-shadow] duration-150 ease-out motion-reduce:transition-none",
                      held ? "z-30 cursor-grabbing shadow-[0_0_0_1.5px_var(--card),0_12px_28px_-6px_#0005]" : "z-10 cursor-grab",
                      tall < 40 ? "flex items-center gap-2 px-2" : "px-2.5 py-2",
                      focus,
                      "focus-visible:z-20",
                    )}
                    style={{
                      top: ((event.start - top) / 60) * hour + 1,
                      height: tall - 2,
                      left: `calc(${(spot.at / spot.of) * 100}% + 2px)`,
                      width: `calc(${100 / spot.of}% - 5px)`,
                      background: `color-mix(in oklab, ${event.color ?? "var(--muted-foreground)"} 24%, var(--card))`,
                    }}
                  >
                    {naming === event.id ? (
                      <input
                        autoFocus
                        aria-label="Name of the event"
                        defaultValue={event.title}
                        placeholder="What is it?"
                        onPointerDown={(press) => press.stopPropagation()}
                        onBlur={(leave) => name(event, leave.target.value)}
                        onKeyDown={(press) => {
                          if (press.key === "Enter") press.currentTarget.blur();
                          if (press.key === "Escape") {
                            press.currentTarget.value = event.title;
                            press.currentTarget.blur();
                          }
                        }}
                        className="w-full bg-transparent text-base font-medium outline-none placeholder:text-foreground/60 md:text-sm"
                      />
                    ) : (
                      <span className={cn("font-medium", tall < 40 ? "truncate" : "line-clamp-2")}>{event.title || "New event"}</span>
                    )}
                    <span className="sr-only">
                      {clock(event.start)} to {clock(event.end)}
                    </span>
                    <span aria-hidden className={cn("block shrink-0 truncate text-xs text-foreground/75 tabular-nums", tall < 40 && "@max-[7rem]/event:hidden")}>
                      {clock(event.start)}
                      {tall >= 40 && <span className="@max-[6rem]/event:hidden"> to {clock(event.end)}</span>}
                    </span>
                    <span aria-hidden onPointerDown={(press) => down(press, "size", event)} className="absolute inset-x-0 bottom-0 grid h-2.5 cursor-ns-resize place-items-center pointer-coarse:h-4">
                      <span className="h-0.75 w-6 rounded-full bg-foreground/50 opacity-0 transition-opacity group-hover/event:opacity-100 group-focus-visible/event:opacity-100 pointer-coarse:opacity-100" />
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <p id={`${id}how`} hidden>
        Arrow keys move it. Shift with up or down changes how long it is. Enter renames it, Delete removes it.
      </p>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
