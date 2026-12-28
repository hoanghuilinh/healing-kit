"use client";

import * as React from "react";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

/** How something repeats. Days are written YYYY-MM-DD, and weekdays are numbers, with 0 for Sunday. */
export interface Repeat {
  /** The first day. */
  start: string;
  unit: "day" | "week" | "month";
  every: number;
  /** Weeks: on which weekdays. */
  days?: number[];
  /** Months: on this date, with -1 for the last day. The 31st of a month that has none is its last day. */
  date?: number;
  /** Months: on the first to fourth weekday of its kind, with -1 for the last one. */
  nth?: number;
  /** The weekday that `nth` counts. */
  day?: number;
  /** No later than this day. */
  until?: string;
  /** Or this many times in all. */
  times?: number;
  /** Days it leaves out. */
  except?: string[];
}

export interface EveryOtherTuesdayProps extends Omit<React.ComponentProps<"div">, "value" | "defaultValue" | "onChange"> {
  value?: Repeat | null;
  defaultValue?: Repeat | null;
  onValueChange?: (value: Repeat | null) => void;
  /** The month to open on, as YYYY-MM. Default is the month of the first day, or this month. */
  defaultMonth?: string;
  /** First day of the week, 0 for Sunday. */
  weekStart?: number;
  /** Color of the days it works out by itself. Dark text goes on top. */
  color?: string;
  /** Writes the rule as a sentence. Swap it to say it in another language. */
  say?: (repeat: Repeat) => string;
  /** For the names of months and weekdays above the calendar. */
  locale?: string;
  /** Sends the rule along with a form, in the format that calendars read (RRULE). */
  name?: string;
}

// Days are counted from 1970, so no clock change or time zone can get in between.
const toDay = (iso: string) => Date.parse(iso) / 864e5;
const toIso = (day: number) => new Date(day * 864e5).toISOString().slice(0, 10);
const weekday = (day: number) => (((day + 4) % 7) + 7) % 7;
const dateOf = (day: number) => new Date(day * 864e5).getUTCDate();
const monthOf = (day: number) => new Date(day * 864e5).getUTCFullYear() * 12 + new Date(day * 864e5).getUTCMonth();
const firstOf = (month: number) => Date.UTC(Math.floor(month / 12), month % 12, 1) / 864e5;
/** Days that are still to come in the month. */
const leftIn = (day: number) => firstOf(monthOf(day) + 1) - day - 1;
const weekOf = (day: number, weekStart: number) => Math.floor((day + 4 - weekStart) / 7);

/** Whether it comes round on this day. The end and the exceptions are left aside. */
function due(repeat: Repeat, day: number, weekStart: number) {
  const start = toDay(repeat.start);
  if (day < start) return false;
  if (repeat.unit === "day") return (day - start) % repeat.every === 0;
  if (repeat.unit === "week") return (weekOf(day, weekStart) - weekOf(start, weekStart)) % repeat.every === 0 && repeat.days!.includes(weekday(day));
  if ((monthOf(day) - monthOf(start)) % repeat.every) return false;
  if (repeat.nth) return weekday(day) === repeat.day && (repeat.nth < 0 ? leftIn(day) < 7 : Math.ceil(dateOf(day) / 7) === repeat.nth);
  return dateOf(day) === repeat.date || (!leftIn(day) && (repeat.date! < 0 || repeat.date! > dateOf(day)));
}

/** Every day it falls on up to `to`, and whether that day is left out. */
function fall(repeat: Repeat, to: number, weekStart: number) {
  const all: { day: number; out: boolean }[] = [];
  const last = Math.min(to, repeat.until ? toDay(repeat.until) : Infinity);
  let left = repeat.times ?? Infinity;
  for (let day = toDay(repeat.start); day <= last && left > 0; day++) {
    if (!due(repeat, day, weekStart)) continue;
    const out = !!repeat.except?.includes(toIso(day));
    if (!out) left--;
    all.push({ day, out });
  }
  return all;
}

/** Far enough ahead to find that many days, and the ones that are left out in between. */
const reach = ({ start, unit, every, except = [] }: Repeat, count: number) => toDay(start) + { day: 1, week: 7, month: 31 }[unit] * every * (count + except.length + 1);

/** The first days it falls on, as YYYY-MM-DD. Handy for reminders and invoices. */
export function datesOf(repeat: Repeat, count = 10, weekStart = 1) {
  return fall(repeat, reach(repeat, count), weekStart)
    .filter((one) => !one.out)
    .slice(0, count)
    .map((one) => toIso(one.day));
}

const CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
/**
 * The rule as calendars write it: DTSTART, RRULE and, if any, EXDATE. The days are whole days.
 * The rrule package only knows days with a time: take out every ";VALUE=DATE" before it reads this.
 */
export function toRRule(repeat: Repeat, weekStart = 1) {
  const bare = (iso: string) => iso.replaceAll("-", "");
  const { unit, every, days, date = 0, nth, day = 0, until, times, except = [] } = repeat;
  const rule = [`FREQ=${{ day: "DAILY", week: "WEEKLY", month: "MONTHLY" }[unit]}`, `INTERVAL=${every}`];
  if (unit === "week") rule.push(`BYDAY=${days!.map((one) => CODES[one])}`, `WKST=${CODES[weekStart]}`);
  else if (unit === "month" && nth) rule.push(`BYDAY=${nth}${CODES[day]}`);
  // "The 31st, or the last day there is" takes a small detour in this language.
  else if (unit === "month") rule.push(date > 28 ? `BYMONTHDAY=${[28, 29, 30, 31].filter((one) => one <= date)};BYSETPOS=-1` : `BYMONTHDAY=${date}`);
  if (until) rule.push(`UNTIL=${bare(until)}`);
  // Calendars count the days that are left out as well, up to the last one.
  else if (times) rule.push(`COUNT=${fall(repeat, reach(repeat, times), weekStart).length}`);
  const lines = [`DTSTART;VALUE=DATE:${bare(repeat.start)}`, `RRULE:${rule.join(";")}`];
  if (except.length) lines.push(`EXDATE;VALUE=DATE:${except.map(bare)}`);
  return lines.join("\n");
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const NTH = ["", "first", "second", "third", "fourth"];
const MONTH = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" });
const list = new Intl.ListFormat("en-US");
const ordinal = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

/** The rule in plain English, such as "Every other Tuesday". */
export function sayRepeat({ start, unit, every, days = [], date = 0, nth, day = 0 }: Repeat) {
  if (unit === "day") return every === 1 ? "Every day" : every === 2 ? "Every other day" : `Every ${every} days`;
  if (unit === "week") {
    const work = days.length === 5 && !days.includes(0) && !days.includes(6);
    const names = work ? "weekday" : list.format(days.toSorted((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((one) => DAYS[one]));
    if (days.length === 7) return every === 1 ? "Every day" : `Every day, every ${every} weeks`;
    if (every === 1) return `Every ${names}`;
    if (every === 2) return days.length === 1 ? `Every other ${names}` : `${work ? "Weekdays" : names}, every other week`;
    return `Every ${every} weeks on ${work ? "weekdays" : names}`;
  }
  const month = MONTH.format(toDay(start) * 864e5);
  const what = nth ? `The ${nth < 0 ? "last" : NTH[nth]} ${DAYS[day]}` : date < 0 ? "The last day" : `The ${ordinal(date)}`;
  if (every === 12) return nth || date < 0 ? `${what} of every ${month}` : `Every ${month} ${date}`;
  return every === 1 ? `${what} of every month` : every === 2 ? `${what} of every other month` : `${what}, every ${every} months`;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** Works out what somebody means who points at a few days, and maybe at some it should not be. The likeliest comes first. */
function readings(on: number[], off: number[], weekStart: number) {
  const [first] = on;
  const start = toIso(first);
  const all = (test: (day: number) => boolean) => on.every(test);
  const gap = (of: (day: number) => number) => on.reduce((sum, one) => gcd(sum, of(one) - of(first)), 0);
  const days = [...new Set(on.map(weekday))].sort();
  const guesses: [cost: number, repeat: Omit<Repeat, "start">][] = [];

  const weeks = gap((day) => weekOf(day, weekStart));
  for (const every of weeks ? [weeks] : [1, 2, 3, 4]) guesses.push([1 + (every - 1) * 0.6 + (days.length - 1) * 0.2, { unit: "week", every, days }]);

  const step = gap((day) => day);
  for (const every of step ? [step] : [1]) {
    const run = on.length > 2 && !(days.length === 5 && !days.includes(0) && !days.includes(6));
    if (every % 7) guesses.push([every === 1 ? (run ? 0.5 : 3) : 2.5 + every * 0.05 + (every > 7 && every % 5 ? 1 : 0), { unit: "day", every }]);
  }

  const months = gap(monthOf);
  const date = Math.max(...on.map(dateOf));
  if (on.length === 1 || months)
    for (const every of months ? [months] : [1, 12]) {
      const cost = every === 12 ? 2.2 : 1.9 + (every - 1) * 0.3;
      if (all((day) => !leftIn(day))) guesses.push([cost - 0.1, { unit: "month", every, date: -1 }]);
      if (all((day) => dateOf(day) === date || (!leftIn(day) && dateOf(day) < date))) guesses.push([cost, { unit: "month", every, date }]);
      const nth = Math.ceil(dateOf(first) / 7);
      if (days.length > 1) continue;
      if (all((day) => leftIn(day) < 7)) guesses.push([cost + 0.05, { unit: "month", every, nth: -1, day: days[0] }]);
      if (nth < 5 && all((day) => Math.ceil(dateOf(day) / 7) === nth)) guesses.push([cost + 0.1, { unit: "month", every, nth, day: days[0] }]);
    }

  return guesses
    .map(([cost, guess]) => {
      const repeat: Repeat = { start, ...guess };
      const except = off.filter((day) => due(repeat, day, weekStart)).map(toIso);
      // A day in between that nobody pointed at speaks against it.
      const extra = fall(repeat, on.at(-1)!, weekStart).filter(({ day }) => !on.includes(day) && !off.includes(day)).length;
      return { cost: cost + except.length * 0.75 + extra, repeat: except.length ? { ...repeat, except } : repeat };
    })
    .toSorted((a, b) => a.cost - b.cost);
}

const never = () => () => {};
const month0 = () => new Date().getFullYear() * 12 + new Date().getMonth();
const now = () => Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 864e5;

const CSS = `@keyframes every-pop { from { opacity: 0; scale: 0.3 } }`;
const word = "rounded-md outline-none has-focus-visible:ring-3 has-focus-visible:ring-ring/60";

/** Point at a day or two in the calendar, and it works out the rule. */
export function EveryOtherTuesday({
  ref,
  value: given,
  defaultValue = null,
  onValueChange,
  defaultMonth,
  weekStart = 1,
  color = "#f2bf4e",
  say = sayRepeat,
  locale = "en-US",
  name,
  className,
  ...props
}: EveryOtherTuesdayProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [own, setOwn] = React.useState(defaultValue);
  const value = given === undefined ? own : given;
  /** The days somebody pointed at, and the ones they took out. */
  const [proof, setProof] = React.useState(() => ({ on: value ? [toDay(value.start)] : [], off: (value?.except ?? []).map(toDay) }));
  // The server cannot know what day it is for the reader.
  const today = React.useSyncExternalStore(never, now, () => null);
  const thisMonth = React.useSyncExternalStore(never, month0, () => null);
  const [shown, setShown] = React.useState(() => (defaultMonth ? monthOf(toDay(`${defaultMonth}-01`)) : value ? monthOf(toDay(value.start)) : null));
  const month = shown ?? thisMonth;
  const [focus, setFocus] = React.useState<number | null>(null);
  const jump = React.useRef(false);

  const commit = (next: Repeat | null) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const end = { ...(value?.until && { until: value.until }), ...(value?.times && { times: value.times }) };
  const learn = (on: number[], off: number[]) => {
    const next = { on: [...new Set(on)].sort((a, b) => a - b), off };
    setProof(next);
    const late = value?.until && toDay(value.until) < next.on.at(-1)!;
    commit({ ...readings(next.on, off, weekStart)[0].repeat, ...(late ? {} : end) });
  };

  const until = month === null ? 0 : firstOf(month + 3);
  const falls = value ? fall(value, until, weekStart) : [];
  const state = new Map(falls.map(({ day, out }, i) => [day, { out, i }]));
  const press = (day: number) => {
    const hit = state.get(day);
    const off = proof.off.filter((one) => one !== day);
    if (!value) learn([day], []);
    // Not lit yet: one more day to go by.
    else if (!hit || hit.out) learn([...proof.on, day], off);
    else if (day !== falls[0].day) {
      // What is lit before it has been seen and left alone, so that part is right.
      const seen = falls.filter((one) => !one.out && one.day < day).map((one) => one.day);
      learn([...proof.on.filter((one) => one !== day), ...seen], [...off, day]);
    } else if (proof.on.length + proof.off.length < 2) {
      setProof({ on: [], off: [] });
      commit(null);
    } else {
      // Without its first day it is the same rule, only later.
      const next = falls.find((one) => one.day > day && !one.out);
      if (!next) return commit(null);
      setProof({ on: [...new Set([next.day, ...proof.on.filter((one) => one > day)])].sort((a, b) => a - b), off });
      commit({ ...value, start: toIso(next.day) });
    }
  };

  const guesses = value && proof.on.length ? readings(proof.on, proof.off, weekStart) : [];
  const spoken = (repeat: Repeat) => say(repeat) + (repeat.except?.length ? ` except ${repeat.except}` : "");
  const others = guesses.filter(({ cost, repeat }, i) => cost < guesses[0].cost + 2 && spoken(repeat) !== spoken(value!) && guesses.findIndex((one) => spoken(one.repeat) === spoken(repeat)) === i).slice(0, 3);
  const short = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
  const tell = (iso: string) => short.format(toDay(iso) * 864e5);
  const but = (repeat: Repeat) => (repeat.except?.length ? `, but not ${list.format(repeat.except.map(tell))}` : "");

  /** Rules that people ask for most, counted from the first day. */
  const common = () => {
    const first = toDay(value!.start);
    const days = value!.days ?? [weekday(first)];
    const months = ([1, 2, 3, 6, 12] as const).map((every) => ({ unit: "month" as const, every, ...(value!.nth ? { nth: value!.nth, day: value!.day } : { date: value!.date ?? dateOf(first) }) }));
    const nth = Math.ceil(dateOf(first) / 7);
    const rest: Omit<Repeat, "start">[] = [
      { unit: "day", every: 1 },
      ...(weekday(first) % 6 ? [{ unit: "week" as const, every: 1, days: [1, 2, 3, 4, 5] }] : []),
      ...[1, 2, 3, 4].map((every) => ({ unit: "week" as const, every, days })),
      ...months,
      { unit: "month", every: 1, date: dateOf(first) },
      ...(nth < 5 ? [{ unit: "month" as const, every: 1, nth, day: weekday(first) }] : []),
      ...(leftIn(first) < 7 ? [{ unit: "month" as const, every: 1, nth: -1, day: weekday(first) }] : []),
      ...(leftIn(first) ? [] : [{ unit: "month" as const, every: 1, date: -1 }]),
    ];
    const all = [value!, ...rest.map((one) => ({ start: value!.start, ...one }))];
    return [...new Map(all.map((one) => [say(one), one]).toReversed() as [string, Repeat][])].toReversed();
  };

  // After a key press the focus follows, also into a month that was not on screen.
  React.useEffect(() => {
    if (!jump.current || focus === null) return;
    jump.current = false;
    const cells = root.current?.querySelectorAll<HTMLElement>(`[data-day="${toIso(focus)}"]`);
    [...(cells ?? [])].find((cell) => cell.checkVisibility())?.focus();
  }, [focus, shown]);
  const keys = (event: React.KeyboardEvent) => {
    const iso = (event.target as HTMLElement).dataset.day;
    if (!iso) return;
    const at = toDay(iso);
    const column = (weekday(at) - weekStart + 7) % 7;
    const inMonth = (by: number) => Math.min(firstOf(monthOf(at) + by) + dateOf(at), firstOf(monthOf(at) + by + 1)) - 1;
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: at - 7, ArrowDown: at + 7, Home: at - column, End: at + 6 - column, PageUp: inMonth(-1), PageDown: inMonth(1) }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    jump.current = true;
    setFocus(to);
    const visible = [...root.current!.querySelectorAll<HTMLElement>(`[data-day="${toIso(to)}"]`)].some((cell) => cell.checkVisibility());
    if (!visible) setShown(monthOf(to));
  };

  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const full = new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" });
  const narrow = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const grids = [0, 1, 2].map((i) => (month ?? monthOf(0)) + i);
  const inView = (day?: number | null) => day != null && grids.includes(monthOf(day));
  const entry = [focus, falls[0]?.day, today].find(inView) ?? firstOf(grids[0]);
  const ending = value?.until ? "until" : value?.times ? "times" : "never";

  return (
    <div ref={root} className={cn("@container/every w-full", month === null && "invisible", className)} {...props}>
      <style href="every-other-tuesday" precedence="component">
        {CSS}
      </style>
      {/* Room for the longest answers, so the days below stay under the pointer. */}
      <div className="min-h-72 @xl/every:min-h-48">
        {value ? (
          <>
            {/* The arrow stands in the padding and takes no room of its own, so it never falls to a line by itself. */}
            <label className={cn("relative block w-fit cursor-pointer pr-[0.75em] text-3xl leading-[1.1] font-semibold tracking-tight text-balance @xl/every:text-5xl", word)}>
              {say(value)}
              <ChevronDownIcon aria-hidden className="-mr-[0.75em] ml-[0.2em] inline size-[0.55em] align-[0.02em] text-muted-foreground" />
              <select
                aria-label="How often"
                value={say(value)}
                onChange={(event) => {
                  const [, next] = common().find(([text]) => text === event.target.value)!;
                  setProof({ on: [toDay(value.start)], off: [] });
                  commit({ ...next, ...end, except: undefined });
                }}
                className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
              >
                {common().map(([text]) => (
                  <option key={text}>{text}</option>
                ))}
              </select>
            </label>
            <div className="mt-2 flex min-h-11 flex-wrap items-center gap-x-1.5 text-muted-foreground">
              from {tell(value.start)},
              <label className={cn("relative -mx-1 inline-flex min-h-11 cursor-pointer items-center gap-1 px-1 font-medium text-foreground", word)}>
                {{ never: "for good", until: "until", times: "only" }[ending]}
                <ChevronDownIcon aria-hidden className="size-4 text-muted-foreground" />
                <select
                  aria-label="When it ends"
                  value={ending}
                  onChange={(event) => {
                    const rest = { ...value, until: undefined, times: undefined };
                    const kind = event.target.value;
                    commit(kind === "until" ? { ...rest, until: toIso(firstOf(monthOf(toDay(value.start)) + 3) - 1) } : kind === "times" ? { ...rest, times: 10 } : rest);
                  }}
                  className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
                >
                  <option value="never">for good</option>
                  <option value="until">until a day</option>
                  <option value="times">a number of times</option>
                </select>
              </label>
              {value.until && (
                <input
                  type="date"
                  aria-label="Last day"
                  min={value.start}
                  value={value.until}
                  onChange={(event) => event.target.value >= value.start && commit({ ...value, until: event.target.value })}
                  className="h-9 rounded-lg bg-secondary px-2.5 text-base text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/60 md:text-sm"
                />
              )}
              {value.times && (
                <>
                  <input
                    type="number"
                    inputMode="numeric"
                    aria-label="How many times"
                    min={1}
                    max={999}
                    value={value.times}
                    onChange={(event) => Number(event.target.value) > 0 && commit({ ...value, times: Math.min(999, Math.round(Number(event.target.value))) })}
                    className="h-9 w-16 rounded-lg bg-secondary px-2.5 text-base text-foreground tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/60 md:text-sm"
                  />
                  {value.times === 1 ? "time" : "times"}
                </>
              )}
              {value.except?.length ? <span>but not {list.format(value.except.map(tell))}</span> : null}
              {(value.date ?? 0) > 28 && <span>or the last day of a shorter month</span>}
            </div>
          </>
        ) : (
          <p className="text-3xl leading-[1.1] font-semibold tracking-tight text-balance text-muted-foreground @xl/every:text-5xl">Point at the first day</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
          {others.length > 0 && <span className="mr-1 text-muted-foreground">Or did you mean</span>}
          {others.map(({ repeat }) => (
            <button
              key={spoken(repeat)}
              type="button"
              onClick={() => commit({ ...repeat, ...end })}
              className="relative min-h-9 rounded-full bg-secondary px-3.5 py-1.5 text-left font-medium text-secondary-foreground outline-none before:absolute before:-inset-1 hover:bg-foreground/10 focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              {say(repeat)}
              {but(repeat)}
            </button>
          ))}
        </div>
      </div>

      <div onKeyDown={keys} className="relative grid gap-x-8 @xl/every:grid-cols-2 @4xl/every:grid-cols-3">
        {grids.map((grid, i) => (
          <div key={i} role="group" aria-label={title.format(firstOf(grid) * 864e5)} className={cn(["", "max-@xl/every:hidden", "max-@4xl/every:hidden"][i])}>
            <p className="flex h-11 items-center pl-3 font-medium" aria-hidden>
              {title.format(firstOf(grid) * 864e5)}
            </p>
            <div className="grid grid-cols-7">
              {Array.from({ length: 7 }, (_, n) => (
                <span key={n} aria-hidden className="grid h-8 place-items-center text-xs text-muted-foreground">
                  {narrow.format((weekStart + n + 3) * 864e5).slice(0, 2)}
                </span>
              ))}
              {/* Six rows at all times, so the page below stays where it is. */}
              {Array.from({ length: 42 }, (_, n) => {
                const lead = (weekday(firstOf(grid)) - weekStart + 7) % 7;
                const day = firstOf(grid) + n - lead;
                if (monthOf(day) !== grid) return <span key={n} aria-hidden className="h-10 @4xl/every:h-9.5" />;
                const hit = state.get(day);
                const lit = !!hit && !hit.out;
                const shownBefore = falls.findIndex((one) => one.day >= firstOf(grids[0]));
                const told = proof.on.includes(day) && lit;
                return (
                  <button
                    key={n}
                    type="button"
                    data-day={toIso(day)}
                    aria-pressed={lit}
                    aria-label={full.format(day * 864e5) + (hit?.out ? ", left out" : "")}
                    aria-current={day === today ? "date" : undefined}
                    tabIndex={day === entry ? 0 : -1}
                    onClick={() => press(day)}
                    onFocus={() => setFocus(day)}
                    className="group/day relative isolate grid h-10 place-items-center text-sm tabular-nums outline-none @4xl/every:h-9.5"
                  >
                    <span aria-hidden className="absolute top-1/2 left-1/2 -z-1 size-9 -translate-1/2 rounded-full group-hover/day:bg-accent group-focus-visible/day:ring-3 group-focus-visible/day:ring-ring/60" />
                    {lit && (
                      <span
                        aria-hidden
                        className={cn("absolute top-1/2 left-1/2 -z-1 size-9 -translate-1/2 rounded-full motion-safe:animate-[every-pop_.35s_cubic-bezier(.3,1.6,.5,1)_backwards]", told && "bg-foreground")}
                        style={{ backgroundColor: told ? undefined : color, animationDelay: `${Math.max(0, hit.i - shownBefore) * 35}ms` }}
                      />
                    )}
                    <span className={cn(lit && (told ? "text-background" : "text-[#1c1812]"), lit && "font-semibold", hit?.out && "text-muted-foreground line-through decoration-2")}>{dateOf(day)}</span>
                    {day === today && <span aria-hidden className={cn("absolute bottom-1.5 size-1 rounded-full", lit ? (told ? "bg-background" : "bg-[#1c1812]") : "bg-foreground")} />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="absolute top-0 right-0 flex">
          {[-1, 1].map((by) => (
            <button
              key={by}
              type="button"
              aria-label={by < 0 ? "Month before" : "Month after"}
              onClick={() => setShown((month ?? 0) + by)}
              className="grid size-11 place-items-center rounded-full outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              {by < 0 ? <ChevronLeftIcon className="size-4.5" /> : <ChevronRightIcon className="size-4.5" />}
            </button>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        {value ? say(value) + but(value) : ""}
      </p>
      {name && value && <input type="hidden" name={name} value={toRRule(value, weekStart)} />}
    </div>
  );
}
