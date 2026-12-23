"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, TrashIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface CalendarEvent {
  id: string;
  title: string;
  /** The day, as `2027-03-10`. */
  day: string;
  /** The last day, for something that takes several. */
  until?: string;
  /** `14:30`, if it has a time. */
  time?: string;
  color?: string;
}

export interface OneOfThoseWeeksProps extends Omit<React.ComponentProps<"section">, "defaultValue"> {
  value?: CalendarEvent[];
  defaultValue?: CalendarEvent[];
  onValueChange?: (events: CalendarEvent[]) => void;
  /** The month to open on, as `2027-03`. */
  defaultMonth?: string;
  /** Today, as `2027-03-10`. Left out, it is the visitor's own. */
  today?: string;
  /** The first day of a week: 0 is Sunday, 1 is Monday. */
  startOn?: number;
  locale?: string;
}

/** Days are whole numbers, counted from 1970. */
const num = (day: string) => Date.parse(day) / 864e5;
const iso = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
const weekOf = (n: number, startOn: number) => n - ((n + 4 - startOn) % 7);
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const early = (a: CalendarEvent, b: CalendarEvent) => ((a.time ?? "") < (b.time ?? "") ? -1 : 1);
const read = (event: CalendarEvent) => ({ event, from: num(event.day), to: Math.max(num(event.day), num(event.until ?? event.day)) });

/** Everything in one week, each on the first line that is free for all of its days. */
function lay(events: CalendarEvent[], start: number, startOn: number) {
  const taken: boolean[][] = [];
  return events
    .map(read)
    .filter((one) => one.from <= start + 6 && one.to >= start)
    .map((one) => ({ ...one, left: Math.max(one.from - start, 0), right: Math.min(one.to - start, 6), part: (start - weekOf(one.from, startOn)) / 7 }))
    .toSorted((a, b) => Number(b.to > b.from) - Number(a.to > a.from) || a.from - b.from || early(a.event, b.event))
    .map((one) => {
      const days = range(one.left, one.right);
      let line = 0;
      while (days.some((d) => taken[line]?.[d])) line++;
      for (const d of days) (taken[line] ??= [])[d] = true;
      return { ...one, line };
    });
}

/** Sizes in rem, for a wide calendar and for a phone. */
const WIDE = { head: 2.5, line: 1.75, thin: 0.5, foot: 0.75 };
const PHONE = { head: 2.75, line: 2.75, thin: 0.4375, foot: 0.625 };
const NARROW = 672;

const watch = (change: () => void) => {
  document.addEventListener("visibilitychange", change);
  return () => document.removeEventListener("visibilitychange", change);
};

/** A month in which a full week is a tall week. Nothing hides behind "3 more". */
export function OneOfThoseWeeks({ value, defaultValue, onValueChange, defaultMonth, today, startOn = 0, locale = "en-US", className, ...props }: OneOfThoseWeeksProps) {
  const theirs = React.useSyncExternalStore(watch, () => new Intl.DateTimeFormat("en-CA").format(new Date()), () => "");
  const now = num(today ?? theirs) || 0;
  const [own, setOwn] = React.useState(defaultValue ?? []);
  const events = value ?? own;
  const [chosen, setMonth] = React.useState(defaultMonth);
  const month = chosen ?? (now ? iso(now).slice(0, 7) : "");
  const [day, setDay] = React.useState<number>();
  const [open, setOpen] = React.useState<number>();
  /** The words being written, for something new (no `id`) or for something that is there. */
  const [draft, setDraft] = React.useState<{ id: string; day: number; text: string }>();
  const [held, setHeld] = React.useState<{ id: string; key: string; dx: number; dy: number; to: number }>();
  const [said, setSaid] = React.useState("");
  const board = React.useRef<HTMLDivElement>(null);
  const hand = React.useRef<{ x: number; y: number; grab: number; ready: boolean; timer?: number }>(null);
  const skip = React.useRef<"click" | "save" | null>(null);

  const first = month ? num(`${month}-01`) : 0;
  const next = month ? num(iso(first + 31).slice(0, 7) + "-01") : 0;
  const active = day ?? (now >= first && now < next ? now : first);
  const opened = open ?? weekOf(now, startOn);

  const write = (options: Intl.DateTimeFormatOptions, n: number) => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(n * 864e5);
  const full = (n: number) => write({ weekday: "long", month: "long", day: "numeric" }, n);
  const halves = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hour12;
  /** `9am`, `2:15pm`, or `14:15` where the day has 24 hours. */
  const clock = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: minute || !halves ? "2-digit" : undefined, timeZone: "UTC" })
      .format(Date.UTC(2000, 0, 1, hour, minute))
      .replace(/\s/g, "")
      .toLowerCase();
  };

  const change = (list: CalendarEvent[]) => {
    setOwn(list);
    onValueChange?.(list);
  };
  const move = (event: CalendarEvent, to: number) => {
    const { from, to: end } = read(event);
    if (to === from) return;
    change(events.map((one) => (one.id === event.id ? { ...one, day: iso(to), ...(one.until && { until: iso(to + end - from) }) } : one)));
    setDay(to);
    setSaid(`${event.title} is on ${full(to)} now`);
  };
  const save = () => {
    const words = draft?.text.trim();
    setDraft(undefined);
    if (!draft || skip.current === "save") return;
    const old = events.find((one) => one.id === draft.id);
    if (!words) return old && change(events.filter((one) => one !== old));
    // "9:30 Dentist" and "2pm Dentist" come with a time. "3 boxes" does not.
    const found = words.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s+(\S.*)$/i);
    const hour = found && (Number(found[1]) % (found[3] ? 12 : 24)) + (/pm/i.test(found[3] ?? "") ? 12 : 0);
    const time = found && (found[2] || found[3]) ? `${String(hour).padStart(2, "0")}:${found[2] ?? "00"}` : undefined;
    const text = { title: time ? found![4] : words, time };
    change(old ? events.map((one) => (one === old ? { ...one, ...text } : one)) : [...events, { id: `new-${Date.now()}`, day: iso(draft.day), ...text }]);
  };
  const focus = (what: string) => requestAnimationFrame(() => board.current?.querySelector<HTMLElement>(what)?.focus());
  const small = () => board.current!.clientWidth < NARROW;

  const dayAt = (x: number, y: number) => {
    const rows = [...board.current!.querySelectorAll<HTMLElement>("[data-week]")];
    const row = rows.findLast((one) => one.getBoundingClientRect().top <= y) ?? rows[0];
    const box = row.getBoundingClientRect();
    return Number(row.dataset.week) + Math.max(0, Math.min(6, Math.floor(((x - box.left) / box.width) * 7)));
  };
  const letGo = () => {
    clearTimeout(hand.current?.timer);
    hand.current = null;
    setHeld(undefined);
  };
  React.useEffect(() => {
    // A finger that has picked something up no longer scrolls the page.
    const box = board.current!;
    const still = (event: TouchEvent) => hand.current?.ready && event.cancelable && event.preventDefault();
    box.addEventListener("touchmove", still, { passive: false });
    return () => box.removeEventListener("touchmove", still);
  }, []);

  // Where everything goes, both ways. The box it is in decides which one counts.
  const list = draft && !draft.id ? [...events, { id: "", title: "", day: iso(draft.day), time: "~" }] : events;
  type Place = { top: number; line: number };
  const weeks: { start: number; thin: boolean; parts: ReturnType<typeof lay>; wide: Place; phone: Place; wideTall: number; phoneTall: number }[] = [];
  const size = { wide: 0, phone: 0 };
  for (let start = first && weekOf(first, startOn); start && start < next; start += 7) {
    const parts = lay(list, start, startOn);
    const lines = Math.max(0, ...parts.map((one) => one.line + 1));
    const thin = start + 6 < now && start !== opened;
    const week = { start, thin, parts, wide: { top: size.wide, line: thin ? WIDE.thin : WIDE.line }, phone: { top: size.phone, line: start === opened ? PHONE.line : PHONE.thin } };
    weeks.push({ ...week, wideTall: WIDE.head + Math.max(lines, thin ? 0 : 1) * week.wide.line + WIDE.foot, phoneTall: PHONE.head + (start === opened ? (parts.length + 1) * PHONE.line : lines * PHONE.thin) + PHONE.foot });
    size.wide += weeks.at(-1)!.wideTall;
    size.phone += weeks.at(-1)!.phoneTall;
  }
  const glide = "motion-safe:transition-[translate,width,height] motion-safe:duration-450 motion-safe:ease-[cubic-bezier(.3,1.15,.4,1)]";
  const button = "grid size-11 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/60";
  const turn = (by: number) => {
    setMonth(iso(by < 0 ? first - 1 : next).slice(0, 7));
    setDay(undefined);
    setDraft(undefined);
  };

  return (
    <section className={className} {...props}>
      <header className="mb-4 flex items-center">
        <h2 className="grow text-3xl font-semibold tracking-tight">
          {month && write({ month: "long" }, first)} <span className="font-normal text-muted-foreground">{month.slice(0, 4)}</span>
        </h2>
        {!!now && (now < first || now >= next) && (
          <button type="button" onClick={() => (setMonth(iso(now).slice(0, 7)), setDay(undefined))} className="h-11 rounded-full px-4 font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/60">
            Today
          </button>
        )}
        <button type="button" aria-label="Previous month" onClick={() => turn(-1)} className={button}>
          <ChevronLeftIcon aria-hidden className="size-5" />
        </button>
        <button type="button" aria-label="Next month" onClick={() => turn(1)} className={cn(button, "-mr-2")}>
          <ChevronRightIcon aria-hidden className="size-5" />
        </button>
      </header>
      <div aria-hidden className="grid grid-cols-7 pb-2 text-sm text-muted-foreground">
        {range(0, 6).map((i) => (
          <span key={i} className="px-2 max-sm:text-center">
            {write({ weekday: "short" }, 3 + startOn + i)}
          </span>
        ))}
      </div>
      <div className="@container">
        <div
          ref={board}
          key={month}
          className="relative h-(--phone) motion-safe:transition-[height,opacity] motion-safe:duration-450 motion-safe:starting:opacity-0 @2xl:h-(--wide)"
          style={{ "--wide": `${size.wide}rem`, "--phone": `${size.phone}rem` } as React.CSSProperties}
        >
          {weeks.map((week) => (
            <div
              key={week.start}
              role="group"
              aria-label={`${write({ month: "long", day: "numeric" }, week.start)} to ${write({ month: "long", day: "numeric" }, week.start + 6)}`}
              data-week={week.start}
              className={cn("absolute inset-x-0 top-0 grid h-(--ph) grid-cols-7 border-t [translate:0_var(--py)] @2xl:h-(--h) @2xl:[translate:0_var(--y)]", glide)}
              style={{ "--y": `${week.wide.top}rem`, "--h": `${week.wideTall}rem`, "--py": `${week.phone.top}rem`, "--ph": `${week.phoneTall}rem` } as React.CSSProperties}
            >
              {range(week.start, week.start + 6).map((n) => {
                const count = week.parts.filter((one) => one.event.id && one.from <= n && one.to >= n).length;
                const event = held && events.find((one) => one.id === held.id);
                const aimed = event && n >= held.to && n <= held.to + read(event).to - read(event).from;
                return (
                  <button
                    key={n}
                    type="button"
                    data-day={n}
                    tabIndex={n === active ? 0 : -1}
                    aria-label={`${full(n)}, ${count ? `${count} ${count > 1 ? "things" : "thing"}` : "free"}`}
                    aria-current={n === now ? "date" : undefined}
                    onClick={() => {
                      setDay(n);
                      if (week.start !== opened && (small() || week.thin)) return setOpen(week.start);
                      setDraft({ id: "", day: n, text: "" });
                    }}
                    onKeyDown={(event) => {
                      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
                      if (!by) return;
                      event.preventDefault();
                      setDay(n + by);
                      if (!weeks.some((one) => n + by >= one.start && n + by <= one.start + 6)) setMonth(iso(n + by).slice(0, 7));
                      focus(`[data-day="${n + by}"]`);
                    }}
                    className={cn(
                      "group/day flex items-start justify-center rounded-xl p-1.5 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset @2xl:justify-between",
                      aimed && "bg-foreground/8 hover:bg-foreground/8",
                    )}
                  >
                    <span className={cn("grid size-7 place-items-center rounded-full text-sm font-medium", (n < first || n >= next) && "text-muted-foreground", n < now && "text-muted-foreground", n === now && "bg-foreground text-background")}>{Number(iso(n).slice(8))}</span>
                    {!week.thin && <PlusIcon aria-hidden className="m-1.5 hidden size-4 opacity-0 group-hover/day:opacity-60 group-focus-visible/day:opacity-60 @2xl:block" />}
                  </button>
                );
              })}
            </div>
          ))}
          {/* All of it lives in one layer, in the order it was given, so whatever moves can glide there. */}
          {events
            .concat(list.slice(events.length))
            .flatMap((event) =>
              weeks.flatMap((week) => {
                const order = week.parts.toSorted((a, b) => a.from - b.from || early(a.event, b.event));
                return week.parts.filter((one) => one.event.id === event.id).map((one) => {
                  const row = order.indexOf(one);
                  return { ...one, week, row, again: order[row - 1]?.from === one.from };
                });
              }),
            )
            .map(({ event, week, from, to, left, right, part, line, row, again }) => {
              const key = `${event.id}:${part}`;
              const long = to > from;
              const list = week.start === opened;
              const lifted = held?.key === key;
              const writing = draft && draft.id === event.id && (event.id || part === 0) ? draft : undefined;
              const place = {
                "--x": `${(left * 100) / 7}cqw`,
                "--y": `${week.wide.top + WIDE.head + line * week.wide.line}rem`,
                "--w": `${((right - left + 1) * 100) / 7}cqw`,
                "--h": week.thin ? "0.25rem" : "1.5rem",
                "--ink": week.thin || long ? "100%" : "0.25rem",
                "--full": week.thin ? 0 : 1,
                "--px": list ? "0cqw" : `${(left * 100) / 7}cqw`,
                "--py": `${week.phone.top + PHONE.head + (list ? row : line) * week.phone.line}rem`,
                "--pw": list ? "100cqw" : `${((right - left + 1) * 100) / 7}cqw`,
                "--ph": list ? "2.75rem" : "0.25rem",
                "--pink": list ? "0.25rem" : "100%",
                "--pfull": list ? 1 : 0,
                "--dx": `${lifted ? held.dx : 0}px`,
                "--dy": `${lifted ? held.dy : 0}px`,
                "--tone": event.color ?? "var(--color-foreground)",
              } as React.CSSProperties;
              const where = "absolute top-0 left-0 h-(--ph) w-(--pw) px-1 [translate:calc(var(--px)+var(--dx))_calc(var(--py)+var(--dy))] @2xl:h-(--h) @2xl:w-(--w) @2xl:[translate:calc(var(--x)+var(--dx))_calc(var(--y)+var(--dy))]";
              if (writing)
                return (
                  <span key={key} style={place} className={cn(where, "z-20 w-full px-0 @2xl:w-[max(var(--w),15rem)] @2xl:[translate:min(var(--x),calc(100cqw-15rem))_var(--y)]")}>
                    <span className="flex h-11 items-center rounded-xl border bg-popover pl-3 text-popover-foreground shadow-lg ring-3 ring-ring/40 @2xl:-mt-2.5">
                      <input
                        autoFocus
                        aria-label={`${event.id ? "Change" : "Add"} something on ${full(from)}`}
                        placeholder="9:30 Dentist"
                        value={writing.text}
                        onChange={(event) => setDraft({ ...writing, text: event.target.value })}
                        onKeyDown={(press) => {
                          if (press.key !== "Enter" && press.key !== "Escape") return;
                          skip.current = press.key === "Escape" ? "save" : null;
                          press.currentTarget.blur();
                          focus(event.id ? `[data-event="${event.id}"]` : `[data-day="${from}"]`);
                        }}
                        onBlur={() => {
                          save();
                          skip.current = null;
                        }}
                        className="min-w-0 grow bg-transparent outline-none placeholder:text-muted-foreground"
                      />
                      {event.id && (
                        <button
                          type="button"
                          aria-label={`Remove ${event.title}`}
                          onPointerDown={(event) => event.preventDefault()}
                          onClick={() => {
                            skip.current = "save";
                            change(events.filter((one) => one.id !== event.id));
                            focus(`[data-day="${from}"]`);
                          }}
                          className="grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60"
                        >
                          <TrashIcon aria-hidden className="size-4.5" />
                        </button>
                      )}
                    </span>
                  </span>
                );
              return (
                <button
                  key={key}
                  type="button"
                  data-event={event.id}
                  aria-label={`${event.time ? `${clock(event.time)} ` : ""}${event.title}, ${full(from)}${long ? ` to ${full(to)}` : ""}`}
                  title={event.title}
                  tabIndex={active >= from && active <= to && active >= week.start && active < week.start + 7 ? 0 : -1}
                  style={place}
                  onPointerDown={(press) => {
                    if (press.button) return;
                    skip.current = null;
                    const touch = press.pointerType === "touch";
                    const grab = small() ? 0 : Math.max(0, Math.min(to - from, dayAt(press.clientX, press.clientY) - from));
                    hand.current = { x: press.clientX, y: press.clientY, grab, ready: !touch };
                    press.currentTarget.setPointerCapture(press.pointerId);
                    // A finger has to rest on it first, or the page could not be scrolled from here.
                    if (touch)
                      hand.current.timer = window.setTimeout(() => {
                        if (!hand.current) return;
                        hand.current.ready = true;
                        navigator.vibrate?.(10);
                        setHeld({ id: event.id, key, dx: 0, dy: 0, to: from });
                      }, 280);
                  }}
                  onPointerMove={(press) => {
                    const { x, y, grab, ready } = hand.current ?? {};
                    if (x === undefined || y === undefined) return;
                    const [dx, dy] = [press.clientX - x, press.clientY - y];
                    if (!ready) return void (Math.hypot(dx, dy) > 8 && letGo());
                    if (!held && Math.hypot(dx, dy) < 5) return;
                    skip.current = "click";
                    setHeld({ id: event.id, key, dx, dy, to: dayAt(press.clientX, press.clientY) - grab! });
                  }}
                  onPointerUp={() => {
                    if (held) move(event, held.to);
                    letGo();
                  }}
                  onPointerCancel={letGo}
                  onContextMenu={(press) => hand.current && press.preventDefault()}
                  onClick={() => {
                    if (skip.current === "click") return void (skip.current = null);
                    setDay(week.start + left);
                    if (week.start !== opened && (small() || week.thin)) return setOpen(week.start);
                    setDraft({ id: event.id, day: from, text: event.time ? `${clock(event.time)} ${event.title}` : event.title });
                  }}
                  onKeyDown={(press) => {
                    if (press.key === "Escape") return letGo();
                    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[press.key];
                    if (!by) return;
                    press.preventDefault();
                    if (from + by >= weeks[0].start && to + by < weeks[0].start + weeks.length * 7) move(event, from + by);
                  }}
                  className={cn(
                    where,
                    "cursor-pointer touch-pan-y text-left outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-3 focus-visible:ring-ring/60",
                    list ? "rounded-xl" : "@max-2xl:pointer-events-none",
                    week.thin && "@2xl:pointer-events-none",
                    lifted ? "z-20 cursor-grabbing rounded-lg bg-popover shadow-xl ring-1 ring-border" : glide,
                    held?.id === event.id && !lifted && "opacity-40",
                  )}
                >
                  <span className="relative flex h-full items-center gap-1.5 overflow-hidden text-sm">
                    <span aria-hidden className="w-13 shrink-0 text-muted-foreground opacity-(--pfull) @2xl:hidden">{!again && `${write({ weekday: "short" }, from)} ${Number(iso(from).slice(8))}`}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "absolute left-(--from) w-(--pink) rounded-full bg-(--tone) motion-safe:transition-[width,left,opacity] motion-safe:duration-300 @2xl:left-0 @2xl:h-full @2xl:w-(--ink)",
                        list ? "h-6" : "h-full",
                        long && !week.thin && "@2xl:rounded-md @2xl:opacity-25",
                        to < now && (week.thin || !long) && "opacity-50",
                      )}
                      style={{ "--from": list ? "3.5rem" : "0rem" } as React.CSSProperties}
                    />
                    <span className={cn("relative flex min-w-0 grow items-baseline gap-1.5 pl-3 opacity-(--pfull) motion-safe:transition-opacity @2xl:pl-2.5 @2xl:opacity-(--full)", to < now && "text-muted-foreground")}>
                      {event.time && <span className="shrink-0 text-xs text-muted-foreground @2xl:hidden @5xl:inline">{clock(event.time)} </span>}
                      <span className="truncate font-medium">{event.title}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          {weeks
            .filter((week) => week.start === opened)
            .map((week) => {
              const on = active >= week.start && active < week.start + 7 ? active : week.start;
              return (
                <button
                  key="add"
                  type="button"
                  onClick={() => setDraft({ id: "", day: on, text: "" })}
                  className="absolute inset-x-0 top-(--at) flex h-11 items-center gap-2 rounded-xl px-1 text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/60 @2xl:hidden"
                  style={{ "--at": `${week.phone.top + PHONE.head + week.parts.length * PHONE.line}rem` } as React.CSSProperties}
                >
                  <PlusIcon aria-hidden className="size-4.5" />
                  Add to {write({ weekday: "long" }, on)}
                </button>
              );
            })}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </section>
  );
}
