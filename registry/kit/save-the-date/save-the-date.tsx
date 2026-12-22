"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { ArrowUpRightIcon, DownloadIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SaveTheDateEvent {
  name: string;
  /** With a time and an offset, such as "2028-06-17T16:00:00+01:00". Only a day, "2028-06-17", makes it last all day. */
  start: string;
  /** An hour after the start when left out. For whole days, the last day. */
  end?: string;
  place?: string;
  details?: string;
  url?: string;
  /** Where it happens, such as "Europe/Lisbon". Leave it out for something online. */
  zone?: string;
}

export interface SaveTheDateProps extends Omit<React.ComponentProps<"button">, "type"> {
  event: SaveTheDateEvent;
  /** Minutes before it starts that the calendar speaks up. 0 keeps it quiet. The file carries this along; the websites do not take it. */
  remind?: number;
  locale?: string;
  /** Color of the top of the calendar page. */
  strip?: string;
  onSave?: (where: "apple" | "google" | "outlook" | "yahoo" | "file") => void;
}

const day = 864e5;
/** 20280617T150000Z */
const stamp = (at: Date) => at.toISOString().replace(/[-:]|\.\d+/g, "");

function read({ start, end, zone }: SaveTheDateEvent) {
  const whole = start.length <= 10;
  const from = new Date(whole ? `${start}T00:00:00Z` : start);
  const to = end ? new Date(whole ? `${end}T00:00:00Z` : end) : new Date(+from + (whole ? 0 : 36e5));
  // A day is the same day for everybody, so it is read in one zone only.
  return { whole, from, to, zone: whole ? "UTC" : zone };
}

/** The file every calendar can open, after RFC 5545: times in UTC, lines of 75 bytes at most. */
function file(event: SaveTheDateEvent, remind: number) {
  const { whole, from, to } = read(event);
  const safe = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const date = (at: Date) => stamp(at).slice(0, 8);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//save-the-date//EN",
    "BEGIN:VEVENT",
    `UID:${stamp(from)}-${event.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}@${location.hostname || "local"}`,
    `DTSTAMP:${stamp(new Date())}`,
    whole ? `DTSTART;VALUE=DATE:${date(from)}` : `DTSTART:${stamp(from)}`,
    whole ? `DTEND;VALUE=DATE:${date(new Date(+to + day))}` : `DTEND:${stamp(to)}`,
    `SUMMARY:${safe(event.name)}`,
    event.place && `LOCATION:${safe(event.place)}`,
    event.details && `DESCRIPTION:${safe(event.details)}`,
    event.url && `URL:${event.url}`,
    ...(remind ? ["BEGIN:VALARM", "ACTION:DISPLAY", `TRIGGER:-PT${remind}M`, `DESCRIPTION:${safe(event.name)}`, "END:VALARM"] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((line) => line !== undefined && line !== "") as string[];
  const bytes = (text: string) => new TextEncoder().encode(text).length;
  return lines
    .map((line) => {
      let [out, row] = ["", ""];
      for (const letter of line) {
        if (bytes(row + letter) > 74) [out, row] = [`${out}${row}\r\n `, ""];
        row += letter;
      }
      return out + row;
    })
    .join("\r\n")
    .concat("\r\n");
}

function links(event: SaveTheDateEvent) {
  const { whole, from, to } = read(event);
  const text = [event.details, event.url].filter(Boolean).join("\n\n");
  const url = (base: string, query: Record<string, string | undefined>) => `${base}${new URLSearchParams(Object.entries(query).filter((pair): pair is [string, string] => Boolean(pair[1])))}`;
  const [first, last] = whole ? [stamp(from).slice(0, 8), stamp(new Date(+to + day)).slice(0, 8)] : [stamp(from), stamp(to)];
  const iso = (at: Date) => (whole ? at.toISOString().slice(0, 10) : at.toISOString().replace(".000", ""));
  return {
    google: url("https://calendar.google.com/calendar/render?", { action: "TEMPLATE", text: event.name, dates: `${first}/${last}`, details: text, location: event.place, ctz: event.zone }),
    outlook: url("https://outlook.live.com/calendar/0/action/compose?", { rru: "addevent", subject: event.name, startdt: iso(from), enddt: iso(whole ? new Date(+to + day) : to), allday: whole ? "true" : undefined, body: text, location: event.place }),
    yahoo: url("https://calendar.yahoo.com/?", { v: "60", title: event.name, st: first, et: whole ? undefined : last, dur: whole ? "allday" : undefined, desc: text, in_loc: event.place }),
  };
}

/** One leaf of a calendar on the wall. It grows with the size of its text. */
function Leaf({ at, zone, locale, strip, week, className, style }: { at: Date; zone?: string; locale: string; strip: string; week?: boolean; className?: string; style?: React.CSSProperties }) {
  const part = (options: Intl.DateTimeFormatOptions) => at.toLocaleDateString(locale, { ...options, timeZone: zone });
  return (
    <span className={cn("flex flex-col overflow-hidden rounded-[.5em] bg-white text-center text-black shadow-[0_0_0_1px_#0000001f]", className)} style={style}>
      <span className="py-[.22em] text-[.62em] leading-none font-semibold tracking-wide text-white uppercase" style={{ background: strip }}>
        {part({ month: "short" })}
      </span>
      <span className="grid flex-1 place-content-center leading-none">
        <span className={cn("font-semibold tracking-tight tabular-nums", week ? "text-[1.1em]" : "text-[1.25em]")}>{part({ day: "numeric" })}</span>
        {week && <span className="mt-[.35em] text-[.4em] font-medium text-black/65">{part({ weekday: "long" })}</span>}
      </span>
    </span>
  );
}

/** Puts something in anyone's calendar. The pages turn to the day, and it says what time that is where you are. */
export function SaveTheDate({ event, remind = 1440, locale = "en-US", strip = "#c8402c", onSave, children = "Save the date", className, ...props }: SaveTheDateProps) {
  const [done, setDone] = React.useState<"" | "file" | "tab">("");
  const { whole, from, to, zone } = read(event);
  const save = (where: "apple" | "google" | "outlook" | "yahoo" | "file") => {
    if (where === "apple" || where === "file") {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([file(event, remind)], { type: "text/calendar;charset=utf-8" }));
      link.download = `${event.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "")}.ics`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      setDone("file");
    } else setDone("tab");
    onSave?.(where);
  };

  return (
    <Popover.Root onOpenChange={(open) => open && setDone("")}>
      <Popover.Trigger
        className={cn(
          "group/date inline-flex h-12 items-center gap-3 rounded-full bg-primary pr-5.5 pl-2.5 font-medium whitespace-nowrap text-primary-foreground outline-none transition-[scale] duration-150 active:scale-97 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
          className,
        )}
        {...props}
      >
        <span aria-hidden className="relative h-[2.35em] w-[2.15em] text-[14px] perspective-[8em]">
          <Leaf at={from} zone={zone} locale={locale} strip={strip} className="absolute inset-0 rounded-[.6em] shadow-[0_0_0_1px_#0000001f,0_.15em_.5em_#00000024]" />
          <Leaf at={from} zone={zone} locale={locale} strip={strip} className="absolute inset-0 origin-top rounded-[.6em] transition-transform duration-300 ease-out group-hover/date:transform-[rotateX(28deg)] group-data-popup-open/date:transform-[rotateX(28deg)] motion-reduce:transition-none" />
        </span>
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={10} collisionPadding={12} className="z-50">
          <Popover.Popup className="w-[min(21rem,var(--available-width))] origin-(--transform-origin) overflow-y-auto rounded-3xl border bg-popover p-5 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-200 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
            <When {...{ event, whole, from, to, zone, locale, strip }} />
            <ul className="mt-4 -mb-2 border-t pt-2">
              {(
                [
                  ["Apple Calendar", "apple"],
                  ["Google Calendar", "google"],
                  ["Outlook", "outlook"],
                  ["Yahoo Calendar", "yahoo"],
                  ["Any other calendar", "file"],
                ] as const
              ).map(([name, where]) => {
                const look = "-mx-2 flex h-11 w-[calc(100%+1rem)] items-center justify-between rounded-xl px-3 text-left font-medium outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50";
                return (
                  <li key={where}>
                    {where === "apple" || where === "file" ? (
                      <button type="button" onClick={() => save(where)} className={look}>
                        {name}
                        <DownloadIcon size={18} className="opacity-60" />
                      </button>
                    ) : (
                      <a href={links(event)[where]} target="_blank" rel="noreferrer" onClick={() => save(where)} className={look}>
                        {name}
                        <ArrowUpRightIcon size={18} className="opacity-60" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
            <p role="status" className="text-sm text-pretty text-muted-foreground not-empty:mt-4 not-empty:border-t not-empty:pt-4">
              {done === "file" && `Open the file you just got, and your calendar does the rest.${remind ? ` It speaks up ${ahead(remind)} before.` : ""}`}
              {done === "tab" && "It is waiting in a new tab. Press Save over there."}
            </p>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function ahead(minutes: number) {
  const [count, unit] = minutes % 10080 === 0 ? [minutes / 10080, "week"] : minutes % 1440 === 0 ? [minutes / 1440, "day"] : minutes % 60 === 0 ? [minutes / 60, "hour"] : [minutes, "minute"];
  return count === 1 ? `${unit === "hour" ? "an" : "a"} ${unit}` : `${count} ${unit}s`;
}

/** Only made when it opens, so it may ask what time it is and where you are. */
function When({ event, whole, from, to, zone, locale, strip }: { event: SaveTheDateEvent; whole: boolean; from: Date; to: Date; zone?: string; locale: string; strip: string }) {
  const [now] = React.useState(() => Date.now());
  const days = Math.round((+from - now) / day);
  // A few days on the way there. The last leaf is the day itself.
  const turns = Math.min(8, Math.abs(days));
  const date = (at: Date, timeZone?: string) => at.toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone });
  const time = (at: Date, timeZone?: string) => at.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", timeZone });
  const near = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const away = Math.abs(days) < 14 ? near.format(days, "day") : Math.abs(days) < 60 ? near.format(Math.round(days / 7), "week") : near.format(Math.round(days / 30.44), "month");
  const long = date(from, zone) !== date(to, zone);
  const here = zone && !whole && (time(from) !== time(from, zone) || date(from) !== date(from, zone));
  return (
    <div className="flex gap-4">
      <div className="shrink-0 text-center">
        <span aria-hidden className="relative block h-[2.75em] w-[2.35em] text-[34px] perspective-[7em]">
          <style href="save-the-date" precedence="default">{`@keyframes save-the-date{75%{opacity:1}to{transform:rotateX(96deg);opacity:0}}`}</style>
          <Leaf at={from} zone={zone} locale={locale} strip={strip} week className="absolute inset-0 shadow-[0_0_0_1px_#0000001f,0_.15em_.5em_#00000024]" />
          {Array.from({ length: turns }, (_, i) => (
            <Leaf
              key={i}
              at={new Date(now + ((+from - now) * i) / turns)}
              zone={zone}
              locale={locale}
              strip={strip}
              week
              className="absolute inset-0 origin-top animate-[save-the-date_260ms_ease-in_both] motion-reduce:hidden"
              style={{ zIndex: turns - i, animationDelay: `${180 + 55 * i + 9 * i * i}ms` }}
            />
          ))}
        </span>
        <p className="mt-2.5 text-sm text-muted-foreground">{away}</p>
      </div>
      <div className="min-w-0">
        <Popover.Title className="text-lg leading-snug font-semibold text-balance">{event.name}</Popover.Title>
        <Popover.Description render={<div />} className="mt-1 text-sm text-pretty text-muted-foreground">
          <p>
            {long && whole ? `${date(from, zone)} to ${date(to, zone)}` : date(from, zone)}
          </p>
          {!whole && (
            <p>
              {time(from, zone)} to {time(to, zone)}
              {here && `, ${zone.split("/").at(-1)!.replaceAll("_", " ")} time`}
            </p>
          )}
          {here && (
            <p className="text-foreground">
              {time(from)}
              {date(from) !== date(from, zone) && ` on ${from.toLocaleDateString(locale, { weekday: "long" })}`} where you are
            </p>
          )}
          {event.place && <p>{event.place}</p>}
        </Popover.Description>
      </div>
    </div>
  );
}
