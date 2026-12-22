"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface LogEvent {
  id: string;
  /** When it happened. A date, or anything `new Date()` can read. */
  at: Date | string | number;
  who: string;
  /** What they did, right after the name: "opened the shop". */
  did: React.ReactNode;
  /** More about it, in its own box. */
  detail?: React.ReactNode;
  icon?: React.ReactNode;
  /** Three or more in a row by one person with the same word fold into one line, such as "photos". */
  fold?: string;
}

export interface DayLogProps extends Omit<React.ComponentProps<"div">, "children"> {
  events: LogEvent[];
  /** How much of the time between two events you can see as space, from 0 to 1. */
  drift?: number;
  /** Hours without news before the line says so. */
  quiet?: number;
  /** The moment "Today" is counted from. */
  now?: Date | string | number;
  /** Time zone to show, such as "Europe/Paris". Default is the reader's own. */
  timeZone?: string;
  locale?: string;
}

const HOUR = 3_600_000;
const never = () => () => {};

/** What happened, with the time in between. Close events sit close, and a quiet week looks like one. */
export function DayLog({ events, drift = 0.6, quiet = 36, now: given, timeZone, locale = "en-US", className, ...props }: DayLogProps) {
  const [open, setOpen] = React.useState<ReadonlySet<string>>(new Set());
  // The page may be built days before it is read, so "Today" waits for the browser.
  const today = React.useSyncExternalStore(never, () => new Date().toDateString(), () => "");
  const now = given ?? (today || null);

  const { day, clock, key } = React.useMemo(() => {
    const dates = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", timeZone });
    const times = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone });
    const keys = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone });
    return { day: (at: Date) => dates.format(at), clock: (at: Date) => times.format(at), key: (at: Date) => keys.format(at) };
  }, [locale, timeZone]);

  const nameOf = (at: Date) => {
    if (now === null) return day(at);
    const away = Math.round((Date.parse(key(new Date(now))) - Date.parse(key(at))) / (24 * HOUR));
    return away === 0 ? "Today" : away === 1 ? "Yesterday" : day(at);
  };

  const rows = React.useMemo(() => {
    const sorted = events.map((event) => ({ ...event, at: new Date(event.at) })).sort((a, b) => b.at.getTime() - a.at.getTime());
    const packs: (typeof sorted)[] = [];
    for (const event of sorted) {
      const pack = packs.at(-1);
      const same = pack && event.fold && pack[0].fold === event.fold && pack[0].who === event.who && key(pack[0].at) === key(event.at);
      if (same) pack.push(event);
      else packs.push([event]);
    }
    return packs.flatMap((pack) => (pack.length >= 3 ? [pack] : pack.map((event) => [event])));
  }, [events, key]);

  return (
    <div className={cn("w-full text-sm", className)} {...props}>
      <ol>
        {rows.map((pack, i) => {
          const first = pack[0];
          const before = rows[i - 1]?.at(-1);
          const hours = before ? (before.at.getTime() - first.at.getTime()) / HOUR : 0;
          const heading = !before || key(before.at) !== key(first.at) ? nameOf(first.at) : null;
          // Grows quickly for minutes and slowly for days, so a long gap is felt without a long scroll.
          const gap = before ? 10 + Math.min(110, Math.log2(1 + hours * 2) * 17) * drift : 0;
          const still = before && hours >= quiet;
          const days = Math.round(hours / 24);
          const more = pack.length > 1;
          const shown = open.has(first.id);
          return (
            <li key={first.id} className="relative">
              {before && (
                <div aria-hidden={!still} className="relative flex items-center pl-14" style={{ height: still ? Math.max(gap, 48) : gap }}>
                  <span className={cn("absolute inset-y-0 left-[17.5px] border-l", still && "border-dashed border-foreground/35")} />
                  {still && <span className="text-xs text-muted-foreground">{days < 2 ? "A quiet day" : `Quiet for ${days} days`}</span>}
                </div>
              )}
              {heading && (
                <h3 className="relative flex h-9 items-center pl-14 font-semibold">
                  {before && <span aria-hidden className="absolute inset-y-0 left-[17.5px] border-l" />}
                  {heading}
                </h3>
              )}
              <div className="relative flex gap-5">
                {i < rows.length - 1 && <span aria-hidden className="absolute top-0 bottom-0 left-[17.5px] border-l" />}
                <span aria-hidden className="relative grid size-9 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground">
                  {first.icon ?? <span className="size-1.5 rounded-full bg-current" />}
                </span>
                <div className="min-w-0 flex-1 pt-2">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="min-w-0 text-pretty text-muted-foreground">
                      <span className="font-medium text-foreground">{first.who}</span> {first.did}
                    </p>
                    <time dateTime={first.at.toISOString()} suppressHydrationWarning className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {clock(first.at)}
                    </time>
                  </div>
                  {first.detail && <div className="mt-2.5">{first.detail}</div>}
                  {more && (
                    <>
                      <button
                        type="button"
                        aria-expanded={shown}
                        onClick={() => {
                          const next = new Set(open);
                          if (!next.delete(first.id)) next.add(first.id);
                          setOpen(next);
                        }}
                        className="-ml-2 flex min-h-11 items-center gap-2 rounded-lg px-2 font-medium outline-none hover:underline hover:underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        {/* One tick for each, placed by when it happened. */}
                        <span aria-hidden className="relative h-3 w-14">
                          {pack.map((event) => (
                            <span key={event.id} className="absolute inset-y-0 w-0.5 rounded-full bg-foreground/45" style={{ left: `${(100 * (1 - (first.at.getTime() - event.at.getTime()) / Math.max(1, first.at.getTime() - pack.at(-1)!.at.getTime()))).toFixed(1)}%` }} />
                          ))}
                        </span>
                        {shown ? "Show less" : `${pack.length - 1} more ${first.fold}`}
                      </button>
                      <div inert={!shown} className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none", shown ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                        <ul className="min-h-0 overflow-hidden">
                          {pack.slice(1).map((event) => (
                            <li key={event.id} className="flex items-baseline justify-between gap-4 py-1.5 text-muted-foreground">
                              <span className="min-w-0 text-pretty">{event.did}</span>
                              <time dateTime={event.at.toISOString()} suppressHydrationWarning className="shrink-0 text-xs tabular-nums">
                                {clock(event.at)}
                              </time>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
