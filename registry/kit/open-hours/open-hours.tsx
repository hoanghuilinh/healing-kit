"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface OpenHoursProps extends Omit<React.ComponentProps<"section">, "children"> {
  /** Seven days, Monday first. Each holds the times it is open, such as ["8:00-12:30", "14:00-18:30"]. An empty one is closed, and "18:00-1:00" goes on past midnight. */
  week: string[][];
  /** Where the door is, such as "Europe/Lisbon". The hours are the ones on the clock over there. */
  timeZone: string;
  /** Days that are not like the others, by date: { "2026-12-25": { hours: [], note: "Christmas" } }. */
  except?: Record<string, { hours: string[]; note?: string }>;
  /** Stands there until the browser knows what time it is. */
  heading?: string;
  /** Decides how times and days are written. */
  locale?: string;
  /** Another moment than now, in milliseconds. */
  moment?: number;
}

const DAY = 1440;

/** "8:00-12:30" in minutes. When it ends before it starts, it ends on the next day. */
const span = (text: string) => {
  const [from, to] = text.split("-").map((one) => {
    const [hours, minutes = 0] = one.split(":").map(Number);
    return hours * 60 + minutes;
  });
  return [from, to > from ? to : to + DAY];
};

/** What the clock on the wall says in another place, and which day it is there. */
const clockIn = (timeZone: string, moment: number) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(moment).map((part) => [part.type, Number(part.value)]));
  return { midnight: Date.UTC(parts.year, parts.month - 1, parts.day), minute: parts.hour * 60 + parts.minute };
};

const everyMinute = (tell: () => void) => {
  const clock = setInterval(tell, 5000);
  return () => clearInterval(clock);
};
const thisMinute = () => Math.floor(Date.now() / 60000);
/** What the server says. Not 0, because clocks in test tools take that for now. */
const unknown = () => 1;

/** The sign on the door. It turns over when the answer changes, and swings a little from it. */
function Sign({ open }: { open: boolean }) {
  const hung = React.useRef<HTMLDivElement>(null);
  const [side, setSide] = React.useState({ open, turns: open ? 0 : 1 });
  if (side.open !== open) setSide({ open, turns: side.turns + 1 });
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const swing = hung.current!.animate({ rotate: ["0deg", "7deg", "-5deg", "3deg", "-1.5deg", "0deg"] }, { duration: 1500, easing: "ease-in-out" });
    return () => swing.cancel();
  }, [side.turns]);

  const face = "absolute inset-0 grid place-items-center rounded-2xl text-3xl font-semibold tracking-tight text-white shadow-lg ring-1 ring-black/10 backface-hidden dark:ring-white/15";
  return (
    <div ref={hung} aria-hidden className="relative h-36 w-44 origin-top perspective-distant">
      <svg viewBox="0 0 176 60" className="absolute inset-x-0 top-1 w-full text-muted-foreground" fill="none" stroke="currentColor" strokeWidth={1.5}>
        <path d="M88 0 26 60M88 0l62 60" />
      </svg>
      <span className="absolute top-0 left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-foreground" />
      <div className="absolute inset-x-0 bottom-0 h-21 transition-transform duration-700 ease-[cubic-bezier(0.3,1.3,0.5,1)] transform-3d motion-reduce:transition-none" style={{ transform: `rotateY(${side.turns * 180}deg)` }}>
        <span className={cn(face, "bg-[#1d6b49]")}>Open</span>
        <span className={cn(face, "rotate-y-180 bg-[#8f3323]")}>Closed</span>
      </div>
    </div>
  );
}

/** Opening hours that know what time it is at the door. Point at another time in the week to ask about that one. */
export function OpenHours({ week, timeZone, except, heading = "Opening hours", locale = "en", moment, className, ...props }: OpenHoursProps) {
  const id = React.useId();
  const tick = React.useSyncExternalStore(everyMinute, thisMinute, unknown);
  const stamp = moment ?? tick * 60000;
  /** The time someone is asking about, in minutes from midnight today. */
  const [asked, setAsked] = React.useState<number>();
  const leaving = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(leaving.current), []);

  const { midnight, minute } = clockIn(timeZone, stamp);
  const weekday = (midnight / 86400000 + 3) % 7;
  /** Yesterday is -1. It may still be going on. */
  const dayAt = (after: number) => {
    const date = new Date(midnight + after * 86400000);
    const other = except?.[date.toISOString().slice(0, 10)];
    return { date, note: other?.note, spans: (other?.hours ?? week[(weekday + after + 7) % 7]).map(span) };
  };
  const times: number[][] = [];
  for (let after = -1; after < 9; after++)
    for (const [from, to] of dayAt(after).spans) {
      const last = times.at(-1);
      // Open until midnight and again from midnight on is just open.
      if (last && last[1] >= after * DAY + from) last[1] = Math.max(last[1], after * DAY + to);
      else times.push([after * DAY + from, after * DAY + to]);
    }

  const time = (at: number, how: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }) => new Intl.DateTimeFormat(locale, { ...how, timeZone: "UTC" }).format(at * 60000);
  const day = (after: number, how: "long" | "short" = "long") => new Intl.DateTimeFormat(locale, { weekday: how, timeZone: "UTC" }).format(dayAt(after).date);
  const at = asked ?? minute;
  const during = times.find(([from, to]) => from <= at && at < to);
  const next = times.find(([from]) => from > at);
  const always = during && during[1] - at > 7 * DAY;
  const answer = () => {
    if (during) return always ? "Open day and night" : `Open until ${during[1] - at > DAY ? `${day(Math.floor(during[1] / DAY))} at ` : ""}${time(during[1])}`;
    if (!next) return "Closed for now";
    const [then, days] = [time(next[0]), Math.floor(next[0] / DAY) - Math.floor(at / DAY)];
    return `Opens ${days === 0 ? "" : asked === undefined && days === 1 ? "tomorrow " : `${day(Math.floor(next[0] / DAY))} `}at ${then}`;
  };
  const wait = always ? 0 : (during?.[1] ?? next?.[0] ?? at) - at;
  const [hours, rest] = [Math.floor(wait / 60), wait % 60];
  const until = [hours && `${hours} ${hours === 1 ? "hour" : "hours"}`, rest && `${rest} ${rest === 1 ? "minute" : "minutes"}`].filter(Boolean).join(" ");
  const known = stamp > 60000;
  const abroad = known && new Intl.DateTimeFormat("en", { hour: "numeric", minute: "numeric", day: "numeric" }).format(stamp) !== new Intl.DateTimeFormat("en", { hour: "numeric", minute: "numeric", day: "numeric", timeZone }).format(stamp);
  const place = timeZone.split("/").at(-1)!.replaceAll("_", " ");
  const when = `${day(Math.floor(at / DAY))} at ${time(at)}`;

  // The lanes only show the part of the day when something is ever open.
  const all = Array.from({ length: 7 }, (_, after) => dayAt(after).spans).flat(2);
  const [first, last] = all.length ? [Math.min(...all), Math.max(...all)] : [540, 1080];
  const [low, high] = [Math.max(0, Math.floor(first / 60) - 1) * 60, last > DAY ? (Math.ceil(last / 60) + 1) * 60 : Math.min(24, Math.ceil(last / 60) + 1) * 60];
  const along = (one: number) => `${((one - low) / (high - low)) * 100}%`;
  const step = high - low > 14 * 60 ? 240 : 180;
  const ticks = Array.from({ length: 12 }, (_, i) => i * step).filter((one) => one > low && one < high);

  const ask = (event: React.PointerEvent<HTMLDivElement>) => {
    clearTimeout(leaving.current);
    const lanes = event.currentTarget.parentElement!.querySelectorAll("[data-lane]");
    const lane = lanes[0].getBoundingClientRect();
    const far = Math.max(0, Math.min(1, (event.clientX - lane.left) / lane.width));
    const row = [...lanes].findLastIndex((one) => one.parentElement!.getBoundingClientRect().top <= event.clientY);
    setAsked(((Math.max(0, row) - weekday + 7) % 7) * DAY + Math.round((low + far * (high - low)) / 15) * 15);
  };
  const leave = (event: React.PointerEvent) => {
    clearTimeout(leaving.current);
    // A finger covers the answer, so it stays for a while after it is gone.
    if (event.pointerType === "mouse") setAsked(undefined);
    else leaving.current = setTimeout(() => setAsked(undefined), 3000);
  };
  const keys = (event: React.KeyboardEvent) => {
    const move = { ArrowLeft: -15, ArrowRight: 15, ArrowUp: -DAY, ArrowDown: DAY }[event.key];
    if (event.key === "Escape" && asked !== undefined) setAsked(undefined);
    else if (move) setAsked((((Math.round(at / 15) * 15 + move) % (7 * DAY)) + 7 * DAY) % (7 * DAY));
    else return;
    event.preventDefault();
  };

  return (
    <section aria-labelledby={id} className={cn("@container w-full", className)} {...props}>
      <div className="grid gap-8 @2xl:grid-cols-[15rem_minmax(0,1fr)] @2xl:items-center @2xl:gap-12">
        <div className="flex items-center gap-5 @2xl:flex-col @2xl:items-start @2xl:gap-6">
          <div className="shrink-0 origin-top-left transition-opacity duration-500 @max-md:-mr-14 @max-md:scale-68 motion-reduce:transition-none" style={{ opacity: known ? 1 : 0 }}>
            <Sign open={Boolean(during)} />
          </div>
          <div className="min-w-0 @2xl:min-h-24">
            <h2 id={id} className="text-2xl leading-tight font-semibold tracking-tight text-balance">
              {!known ? heading : asked === undefined ? answer() : when}
            </h2>
            <p className="mt-1.5 text-muted-foreground">
              {known && (asked !== undefined ? answer() : `${wait && until ? `${during ? "Closes" : "That is"} in ${until}.` : ""}${abroad ? ` It is ${time(minute)} in ${place}.` : ""}`)}
              {"\u200b"}
            </p>
          </div>
        </div>
        <div className="relative select-none">
          <ul>
            {Array.from({ length: 7 }, (_, row) => {
              const after = (row - weekday + 7) % 7;
              const { spans, note } = dayAt(after);
              const mine = known && Math.floor(at / DAY) === after;
              return (
                <li key={row} className={cn("grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-3 py-2 text-sm transition-colors duration-200 @lg:grid-cols-[3rem_minmax(0,1fr)_12.5rem] @lg:py-2.5", known ? (mine ? "text-foreground" : "text-muted-foreground") : "text-foreground")}>
                  <span className={cn("text-base", mine && "font-semibold")}>{day(after, "short")}</span>
                  <span className={cn("text-right @lg:order-3 @lg:text-left", mine && "font-medium")}>
                    {spans.length ? spans.map(([from, to]) => (to - from < DAY ? `${time(from)} – ${time(to)}` : "All day")).join(", ") : "Closed"}
                    {note && <span className="block text-xs">{note}</span>}
                  </span>
                  <span aria-hidden data-lane="" className="relative col-span-full mt-1.5 h-2.5 rounded-full bg-muted @lg:order-2 @lg:col-span-1 @lg:mt-0 @lg:h-4">
                    {spans.map(([from, to]) => (
                      <span key={from} className={cn("absolute inset-y-0 rounded-full transition-colors duration-200", mine ? "bg-[#1d6b49] dark:bg-[#3f9c72]" : "bg-foreground/22")} style={{ left: along(from), width: `${((to - from) / (high - low)) * 100}%` }} />
                    ))}
                    {mine && <span className="absolute -inset-y-1.5 w-0.75 -translate-x-1/2 rounded-full bg-foreground ring-3 ring-background" style={{ left: along(Math.max(low, Math.min(high, at - after * DAY))) }} />}
                  </span>
                </li>
              );
            })}
          </ul>
          <div aria-hidden className="grid grid-cols-[minmax(0,1fr)] pt-1 text-xs text-muted-foreground @lg:grid-cols-[3rem_minmax(0,1fr)_12.5rem] @lg:gap-x-3">
            <span className="relative h-4 @lg:col-start-2">
              {ticks.map((one) => (
                <span key={one} className="absolute -translate-x-1/2" style={{ left: along(one) }}>
                  {time(one, { hour: "numeric" })}
                </span>
              ))}
            </span>
          </div>
          {/* Lies over the week, so the days underneath can still be read one by one. */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Ask about another time"
            aria-valuemin={0}
            aria-valuemax={7 * DAY - 15}
            aria-valuenow={((at % (7 * DAY)) + 7 * DAY) % (7 * DAY)}
            aria-valuetext={`${when}: ${answer()}`}
            onKeyDown={keys}
            onBlur={() => setAsked(undefined)}
            onPointerDown={ask}
            onPointerMove={ask}
            onPointerLeave={leave}
            className="absolute -inset-2 cursor-crosshair touch-pan-y rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
      </div>
    </section>
  );
}
