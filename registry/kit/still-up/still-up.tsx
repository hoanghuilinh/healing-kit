"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface StillUpService {
  id: string;
  name: string;
}

export interface StillUpIncident {
  /** Ids of the services it touched. */
  services: string[];
  /** When it began, such as "2026-11-24T14:05Z". */
  from: string;
  /** When it was over. Left out, it is still going on. */
  to?: string;
  /** Slow is the milder one: it does not count against the uptime. */
  kind: "down" | "slow";
  /** What went wrong, in words anyone gets. */
  what: string;
}

export interface StillUpProps extends Omit<React.ComponentProps<"section">, "children"> {
  services: StillUpService[];
  incidents: StillUpIncident[];
  /** When it was last looked at. The last day ends here. */
  checked: string;
  /** How many days to look back. */
  days?: number;
  /** How many incidents to tell about before the rest folds away. */
  tell?: number;
  /** Said on top. Left out, it says how things are right now. */
  heading?: string;
  /** Where the days begin and what the clock says, such as "Europe/Paris". */
  timeZone?: string;
  locale?: string;
}

const DAY = 86400000;
const color = { down: "bg-red-600 dark:bg-red-500", slow: "bg-amber-500 dark:bg-amber-400" };
const tint = { down: "bg-red-600/25 dark:bg-red-500/35", slow: "bg-amber-500/30 dark:bg-amber-400/30" };

const long = (ms: number) => {
  const minutes = Math.max(1, Math.round(ms / 60000));
  const [d, h, m] = [Math.floor(minutes / 1440), Math.floor((minutes % 1440) / 60), minutes % 60];
  return [d && `${d} ${d === 1 ? "day" : "days"}`, h && `${h} h`, m && !d && `${m} min`].filter(Boolean).slice(0, 2).join(" ");
};

/** The first moment of each of the last days, and of the one after them. */
const midnights = (now: number, days: number, timeZone: string) => {
  const clock = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
  const ahead = (at: number) => {
    const part = Object.fromEntries(clock.formatToParts(at).map(({ type, value }) => [type, Number(value)]));
    return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute) - Math.floor(at / 60000) * 60000;
  };
  const first = Math.floor((now + ahead(now)) / DAY) - days + 1;
  return Array.from({ length: days + 1 }, (_, i) => (first + i) * DAY).map((at) => at - ahead(at - ahead(at)));
};

/** How things have been lately, one stripe for each day. Trouble sits at the hour it happened, and says what it was. */
export function StillUp({ ref, services, incidents, checked, days = 90, tell = 2, heading, timeZone = "UTC", locale = "en", className, ...props }: StillUpProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const input = React.useRef<HTMLInputElement>(null);
  const id = React.useId();
  const [day, setDay] = React.useState<number | null>(null);
  const [byHand, setByHand] = React.useState(false);
  const [all, setAll] = React.useState(false);

  const now = Date.parse(checked);
  const edges = React.useMemo(() => midnights(now, days, timeZone), [now, days, timeZone]);
  const start = edges[0];
  const dayOf = (at: number) => edges.findLastIndex((edge) => edge <= at);
  const through = (at: number, on: number) => (Math.min(Math.max(at, edges[on]), edges[on + 1]) - edges[on]) / (edges[on + 1] - edges[on]);
  const write = (at: number, how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...how, timeZone }).format(at).replace(/\s(?=[AP]M)/, "\u00a0");
  const past = incidents
    .map((one) => ({ ...one, start: Date.parse(one.from), end: one.to ? Date.parse(one.to) : now, open: !one.to }))
    .filter((one) => one.end > start && one.start < now)
    .sort((a, b) => b.start - a.start);

  /** The hours of trouble a service had on a day. */
  const trouble = (service: string, at: number) =>
    past.flatMap((one) => {
      const [from, to] = [Math.max(one.start, edges[at]), Math.min(one.end, edges[at + 1], now)];
      return one.services.includes(service) && to > from ? [{ ...one, from, to }] : [];
    });
  const sum = (list: { from: number; to: number }[]) => list.reduce((total, one) => total + one.to - one.from, 0);
  const reading = (service: string, at: number) => {
    const list = trouble(service, at);
    const down = sum(list.filter((one) => one.kind === "down"));
    if (down) return `Down for ${long(down)}`;
    return list.length ? `Slow for ${long(sum(list))}` : "Fine";
  };
  const uptime = (service: string) => {
    const down = past.filter((one) => one.kind === "down" && one.services.includes(service)).reduce((total, one) => total + one.end - Math.max(one.start, start), 0);
    // Rounded down, so that 100% means it never went away.
    return `${(Math.floor((1 - down / (now - start)) * 10000) / 100).toLocaleString(locale)}%`;
  };

  const open = (kind: "down" | "slow") => services.filter((service) => past.some((one) => one.open && one.kind === kind && one.services.includes(service.id))).map((service) => service.name);
  const [down, slow] = [open("down"), open("slow").filter((name) => !open("down").includes(name))];
  const state = [down.length && `Down right now: ${down.join(", ")}`, slow.length && `Slow right now: ${slow.join(", ")}`].filter(Boolean).join(". ") || "Everything is working";

  const spot = (at: number) => ({ left: `calc((100% + var(--gap)) * ${at / days})`, width: `calc((100% + var(--gap)) / ${days} - var(--gap))` });
  const point = (event: React.PointerEvent) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setDay(Math.max(0, Math.min(days - 1, Math.floor(((event.clientX - left) / width) * days))));
  };
  const date = (at: number, weekday?: "long") => (at === days - 1 ? "Today" : write(edges[at] + DAY / 2, { weekday, month: weekday ?? "short", day: "numeric" }));
  const seen = day ?? days - 1;
  const bad = services.filter((service) => trouble(service.id, seen).length);

  return (
    <section ref={root} aria-labelledby={id} className={cn("@container w-full text-foreground", className)} {...props}>
      <h2 id={id} className="text-2xl leading-tight font-semibold tracking-tight text-balance">
        {heading ?? state}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Checked <time dateTime={checked}>{write(now, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" })}</time>
      </p>

      <div
        className={cn("relative mt-6 touch-pan-y rounded-lg select-none", !byHand && "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-8 has-[:focus-visible]:outline-ring/80")}
        onPointerDown={(event) => {
          event.preventDefault();
          setByHand(true);
          input.current?.focus({ preventScroll: true });
          if (event.pointerType !== "mouse") event.currentTarget.setPointerCapture(event.pointerId);
          point(event);
        }}
        onPointerMove={(event) => (event.pointerType === "mouse" || event.buttons > 0) && point(event)}
        onPointerLeave={(event) => event.pointerType === "mouse" && setDay(null)}
      >
        <ul className="space-y-5 [--gap:1px] @lg:[--gap:2px]">
          {services.map((service) => {
            const state = down.includes(service.name) ? "down" : slow.includes(service.name) ? "slow" : undefined;
            const kinds = Array.from({ length: days }, (_, i) => trouble(service.id, i)).map((list) => (list.some((one) => one.kind === "down") ? "down" : list[0]?.kind));
            const count = past.filter((one) => one.services.includes(service.id)).length;
            return (
              <li key={service.id}>
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <p className="flex min-w-0 items-center gap-2 font-medium">
                    <span className="truncate">{service.name}</span>
                    {state && (
                      <span className="flex shrink-0 items-center gap-1.5 font-normal text-muted-foreground">
                        <span className={cn("size-2 rounded-full", color[state])} aria-hidden />
                        {state} right now
                      </span>
                    )}
                  </p>
                  <p className={cn("shrink-0 tabular-nums", day !== null && reading(service.id, day) !== "Fine" ? "font-medium" : "text-muted-foreground")}>{day === null ? uptime(service.id) : reading(service.id, day)}</p>
                </div>
                <div role="img" aria-label={`${uptime(service.id)} up over ${days} days, ${count || "no"} ${count === 1 ? "incident" : "incidents"}`} className="relative mt-2 h-10 transition-[clip-path] duration-900 ease-out motion-reduce:transition-none motion-safe:starting:[clip-path:inset(0_100%_0_0)] [clip-path:inset(0_-4px_0_0)]">
                  <div className="flex h-full gap-(--gap)">
                    {Array.from({ length: days }, (_, i) => (
                      <span key={i} className={cn("flex-1 rounded-[2px]", kinds[i] ? tint[kinds[i]] : "bg-foreground/12")} style={i === days - 1 ? { flexShrink: 0, clipPath: `inset(0 0 ${(100 - (through(now, i) || 1) * 100).toFixed(2)}% 0)` } : undefined} />
                    ))}
                  </div>
                  {day !== null && <span className="absolute inset-y-0 rounded-[2px] bg-foreground/40" style={spot(day)} />}
                  {past
                    .filter((one) => one.services.includes(service.id))
                    .flatMap((one) => {
                      const first = Math.max(0, dayOf(one.start));
                      return Array.from({ length: dayOf(one.end - 1) - first + 1 }, (_, i) => first + i).map((at) => {
                        const [from, to] = [through(one.start, at), through(one.end, at)];
                        return <span key={`${one.from}${at}`} className={cn("absolute min-h-1.5 rounded-[2px]", color[one.kind])} style={{ ...spot(at), top: `min(${(from * 100).toFixed(2)}%, 100% - 0.375rem)`, height: `${((to - from) * 100).toFixed(2)}%` }} />;
                      });
                    })}
                </div>
              </li>
            );
          })}
        </ul>
        <input
          ref={input}
          type="range"
          aria-label="Day"
          aria-valuetext={`${date(seen, "long")}. ${bad.length ? bad.map((service) => `${service.name}: ${reading(service.id, seen).toLowerCase()}`).join(". ") : "Everything was fine"}`}
          min={0}
          max={days - 1}
          value={seen}
          onChange={(event) => setDay(Number(event.target.value))}
          onFocus={() => setDay((now) => now ?? days - 1)}
          onBlur={() => setDay(null)}
          onKeyDown={() => setByHand(false)}
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
        <div aria-hidden className="relative mt-2 flex h-6 items-center justify-between text-xs text-muted-foreground tabular-nums">
          <span className={cn("transition-opacity", day !== null && day < days * 0.2 && "opacity-0")}>{days} days ago</span>
          <span className={cn("transition-opacity", day !== null && day > days * 0.8 && "opacity-0")}>Today</span>
          {day !== null && (
            <span className="absolute rounded-full bg-foreground px-2 py-1 font-medium whitespace-nowrap text-background" style={{ left: `${((day + 0.5) / days) * 100}%`, translate: `${(-(day + 0.5) / days) * 100}%` }}>
              {date(day)}
            </span>
          )}
        </div>
      </div>

      {past.length ? (
        <ol className="mt-4 divide-y border-t text-sm">
          {past.slice(0, all ? undefined : tell).map((one) => {
            const [first, last] = [one.start, one.end - 1].map(dayOf);
            const off = day !== null && (day < first || day > last);
            return (
              <li key={one.from + one.what} className="flex gap-3 py-3.5" onPointerEnter={(event) => event.pointerType === "mouse" && setDay(Math.max(0, first))} onPointerLeave={() => setDay(null)}>
                <span aria-hidden className={cn("mt-1.5 h-2.5 w-1.5 shrink-0 rounded-[2px] transition-opacity", color[one.kind], off && "opacity-30")} />
                <div className="min-w-0">
                  <p className={cn("text-pretty transition-colors", off ? "text-muted-foreground" : "font-medium")}>{one.what}</p>
                  <p className="mt-0.5 text-muted-foreground">
                    {one.services.map((service) => services.find((known) => known.id === service)?.name).join(", ")} {one.open ? `${one.kind} since ${write(one.start, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : `${one.kind} for ${long(one.end - one.start)}, ${write(one.start, { month: "short", day: "numeric" })}`}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-4 border-t pt-3.5 text-sm text-muted-foreground">Nothing went wrong in {days} days.</p>
      )}
      {past.length > tell && !all && (
        <button type="button" onClick={() => setAll(true)} className="-ml-3 h-9 rounded-full px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/80">
          {past.length - tell} earlier
        </button>
      )}
    </section>
  );
}
