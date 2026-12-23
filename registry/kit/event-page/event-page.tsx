"use client";

import * as React from "react";
import { ArrowDownIcon, ArrowsOppositeDirectionXIcon, CalendarPlusIcon, CheckIcon, PlusIcon, UndoIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface EventPageSession {
  id: string;
  /** Two sessions with the same title are the same thing twice: picking one lets go of the other. */
  title: string;
  /** A sentence or two. */
  text: string;
  with?: string;
  /** One of `places`. */
  place: string;
  /** Hours of the day: 19.5 is half past seven in the evening, 24.5 is half an hour after midnight. */
  from: number;
  to: number;
}

export interface EventPageProps extends Omit<React.ComponentProps<"main">, "children"> {
  name: string;
  /** One sentence under the name. */
  line: string;
  /** Such as `2027-07-17`. */
  date: string;
  /** Where the clock hangs, such as `America/New_York`. */
  zone: string;
  /** Where it is, the way you would write it on an envelope. */
  address: string;
  /** Fills the top of the page. */
  picture: React.ReactNode;
  /** Address of a picture, for search engines. */
  photo?: string;
  ticket: { label: string; href: string; note?: string };
  /** Up to four, one column each. */
  places: string[];
  sessions: EventPageSession[];
  /** Moments worth a line across the schedule, such as sunset or the last train. */
  marks?: { at: number; label: string }[];
  notes?: { title: string; text: string }[];
  defaultPicked?: string[];
  onPickedChange?: (ids: string[]) => void;
  /** From the first hour to the last. White text goes on top, so keep them dark enough. */
  sky?: string[];
  /** Height of an hour on a wide screen. */
  hour?: number;
  /** Language for the date and the times. */
  locale?: string;
}

const same = (a: EventPageSession, b: EventPageSession) => a !== b && a.title === b.title;
const clash = (a: EventPageSession, b: EventPageSession) => a !== b && a.from < b.to && b.from < a.to;
const begin = (one: EventPageSession | { at: number }) => ("at" in one ? one.at : one.from);

/** The moment when a clock in `zone` is this many hours past midnight of that date. */
function moment(date: string, hours: number, zone: string) {
  const wanted = Date.parse(`${date}T00:00Z`) + hours * 36e5;
  const shown = (at: number) => {
    const part = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(at).map((one) => [one.type, +one.value]));
    return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute);
  };
  const close = wanted - (shown(wanted) - wanted);
  return new Date(close - (shown(close) - wanted));
}

/** One calendar file with everything you picked in it, after RFC 5545. */
function calendar(picked: EventPageSession[], { name, date, zone, address }: Pick<EventPageProps, "name" | "date" | "zone" | "address">) {
  const stamp = (at: Date) => at.toISOString().replace(/[-:]|\.\d+/g, "");
  const safe = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const lines = picked.flatMap((one) => [
    "BEGIN:VEVENT",
    `UID:${date}-${one.id}@${location.hostname || "local"}`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(moment(date, one.from, zone))}`,
    `DTEND:${stamp(moment(date, one.to, zone))}`,
    `SUMMARY:${safe(`${one.title} (${name})`)}`,
    `LOCATION:${safe(`${one.place}, ${address}`)}`,
    `DESCRIPTION:${safe(one.text)}`,
    "END:VEVENT",
  ]);
  const bytes = (text: string) => new TextEncoder().encode(text).length;
  // No line may be longer than 75 bytes; the rest goes on the next one, after a space.
  const fold = (line: string) => [...line].reduce((rows, letter) => (bytes(rows.at(-1)! + letter) > 74 ? [...rows, ` ${letter}`] : [...rows.slice(0, -1), rows.at(-1)! + letter]), [""]).join("\r\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//event-page//EN", ...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}

/** A page for one day or one night, with a schedule that lights up what you pick. */
export function EventPage({
  name,
  line,
  date,
  zone,
  address,
  picture,
  photo,
  ticket,
  places,
  sessions,
  marks = [],
  notes = [],
  defaultPicked = [],
  onPickedChange,
  sky = ["#8c5c62", "#54506a", "#2b3352", "#141a32"],
  hour = 144,
  locale = "en-US",
  className,
  ...props
}: EventPageProps) {
  const [picked, setPicked] = React.useState(defaultPicked);
  const [before, setBefore] = React.useState<string[]>();
  const [news, setNews] = React.useState("");
  const anchor = React.useId();

  const list = sessions.toSorted((a, b) => a.from - b.from || places.indexOf(a.place) - places.indexOf(b.place));
  const mine = list.filter((one) => picked.includes(one.id));
  const [opens, closes] = [Math.floor(list[0].from * 2) / 2, Math.max(...list.map((one) => one.to))];
  const time = (at: number, short?: boolean) => {
    const text = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: short && !(at % 1) ? undefined : "2-digit", timeZone: "UTC" }).format(Date.UTC(2000, 0, 1, 0, Math.round(at * 60)));
    return text.replace(/\s/g, " ");
  };
  const when = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(Date.parse(date));

  const change = (next: string[], words: string) => {
    setBefore(picked);
    setPicked(next);
    setNews(words);
    onPickedChange?.(next);
  };
  const pick = (one: EventPageSession) => {
    if (picked.includes(one.id)) return change(picked.filter((id) => id !== one.id), `Let go of ${one.title}`);
    const out = mine.filter((other) => clash(one, other) || same(one, other));
    change([...picked.filter((id) => !out.some((other) => other.id === id)), one.id], out.length ? `Instead of ${out.map((other) => (same(one, other) ? `the one at ${time(other.from)}` : other.title)).join(" and ")}` : `Picked ${one.title}`);
  };
  const undo = () => {
    if (!before) return;
    setPicked(before);
    setBefore(undefined);
    setNews("Undone");
    onPickedChange?.(before);
  };
  const save = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([calendar(mine, { name, date, zone, address })], { type: "text/calendar;charset=utf-8" }));
    link.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1e4);
  };

  // Rows of a quarter of an hour. A row can grow when a text needs it, and the clock on the left moves along.
  const row = (at: number) => Math.round((at - opens) * 4) + 2;
  const hours = Array.from({ length: Math.floor(closes) - Math.ceil(opens) + 1 }, (_, i) => Math.ceil(opens) + i);
  const facts = {
    name,
    description: line,
    image: photo,
    startDate: moment(date, opens, zone).toISOString(),
    endDate: moment(date, closes, zone).toISOString(),
    location: { "@type": "Place", name: address, address },
    subEvent: list.map((one) => ({ "@type": "Event", name: one.title, startDate: moment(date, one.from, zone).toISOString(), endDate: moment(date, one.to, zone).toISOString(), location: { "@type": "Place", name: one.place, address } })),
  };

  return (
    <main className={cn("bg-background text-foreground", className)} {...props}>
      {/* Search engines show an event as an event when they can read it as one. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Event", ...facts }).replace(/</g, "\\u003c") }} />

      <header className="relative isolate flex min-h-[min(54rem,100svh)] flex-col overflow-hidden text-white">
        <div className="absolute inset-0 -z-1">{picture}</div>
        <div className="mx-auto flex w-full max-w-[84rem] grow flex-col px-5 pt-14 pb-8 sm:px-10 sm:pt-20 sm:pb-12">
          <h1 className="max-w-[6ch] text-[clamp(4rem,13.5vw,11rem)] leading-[0.84] font-semibold tracking-[-0.05em]">{name}</h1>
          <p className="mt-8 max-w-[20ch] text-lg text-pretty sm:mt-12 sm:max-w-[34ch] sm:text-xl">{line}</p>
          <div className="mt-auto flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pt-16">
            {/* The soft patch keeps the words apart from whatever the picture has down there. */}
            <p className="relative text-lg leading-snug font-medium before:absolute before:-inset-5 before:-z-1 before:rounded-full before:bg-[#0a1a1e]/70 before:blur-xl sm:text-xl">
              {when}
              <br />
              {time(opens, true)} to {time(closes, true)}
              <br />
              {address}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a href={ticket.href} className="flex h-12 items-center rounded-full bg-[#ffd98a] px-6 font-semibold text-[#2a1c05] outline-none hover:bg-[#ffe3a8] focus-visible:ring-4 focus-visible:ring-white/70">
                {ticket.label}
              </a>
              <a href={`#${anchor}`} className="flex h-12 items-center gap-2 rounded-full bg-[#101a2c]/85 px-5 font-medium outline-none hover:bg-[#1b2740]/90 focus-visible:ring-4 focus-visible:ring-white/70">
                What is on
                <ArrowDownIcon className="size-4.5" />
              </a>
            </div>
          </div>
        </div>
      </header>

      <section aria-labelledby={anchor} className="mx-auto max-w-[84rem] px-0 pt-16 sm:px-6 sm:pt-24">
        <div className="px-5 sm:px-4">
          <h2 id={anchor} className="scroll-mt-8 text-3xl font-semibold tracking-tight sm:text-5xl">
            Plan your own way through
          </h2>
          <p className="mt-3 max-w-[52ch] text-pretty text-muted-foreground sm:text-lg">Pick what you want to see and it lights up. When two things happen at the same time, the second one takes the place of the first.</p>
        </div>

        <div className="relative mt-8 text-white sm:mt-10 sm:rounded-3xl" style={{ background: `linear-gradient(${sky.join(", ")})`, "--unlit": `color-mix(in oklab, ${sky.at(-1)} 89%, white)`, "--hover": `color-mix(in oklab, ${sky.at(-1)} 80%, white)` } as React.CSSProperties}>
          <div
            className="relative isolate grid grid-cols-[minmax(0,1fr)] gap-2 px-3 pt-3 pb-6 sm:p-4 lg:auto-rows-[minmax(calc(var(--hour)/4),auto)] lg:grid-cols-[5.5rem_repeat(var(--places),minmax(0,1fr))] lg:gap-x-2.5 lg:gap-y-0 lg:pr-5 lg:pb-8"
            style={{ "--hour": `${hour}px`, "--places": places.length } as React.CSSProperties}
          >
            {places.map((place, i) => (
              <p key={place} className="sticky top-3 z-2 hidden h-9 items-center self-start rounded-full bg-(--unlit) px-4 text-sm font-medium lg:flex" style={{ gridRow: 1, gridColumn: i + 2 }}>
                {place}
              </p>
            ))}
            {hours.map((at) => (
              <p key={at} aria-hidden className="hidden border-t border-white/12 pl-2 text-sm text-white/85 lg:block" style={{ gridRow: row(at), gridColumn: "1 / -1" }}>
                <span className="mt-1.5 block">{time(at, true)}</span>
              </p>
            ))}
            {[...list, ...marks].toSorted((a, b) => begin(a) - begin(b)).map((one) => {
              if ("at" in one)
                return (
                  <p
                    key={one.label}
                    className="flex items-center gap-3 px-2 py-3 text-sm font-medium text-[#ffd98a] before:order-1 before:grow before:border-t before:border-dashed before:border-current/70 lg:relative lg:top-(--late) lg:-z-1 lg:col-[1/-1] lg:row-(--row) lg:block lg:h-0 lg:p-0 lg:pl-2 lg:leading-tight lg:before:absolute lg:before:inset-x-0"
                    style={{ "--row": Math.floor((one.at - opens) * 4) + 2, "--late": `${(((((one.at - opens) * 4) % 1) * hour) / 4).toFixed(1)}px` } as React.CSSProperties}
                  >
                    <span className="lg:mt-1.5 lg:block">{one.label}</span> <span className="font-normal lg:block">{time(one.at)}</span>
                  </p>
                );
              const on = picked.includes(one.id);
              const busy = !on && mine.find((other) => clash(one, other));
              const twin = list.find((other) => same(one, other));
              const Sign = on ? CheckIcon : busy ? ArrowsOppositeDirectionXIcon : PlusIcon;
              return (
                <article
                  key={one.id}
                  data-on={on || undefined}
                  className="group/card relative flex flex-col rounded-2xl bg-(--unlit) p-4 transition-[background-color,box-shadow,color] duration-300 not-data-on:hover:bg-(--hover) has-focus-visible:ring-4 has-focus-visible:ring-white/80 data-on:bg-[#ffd98a] data-on:text-[#2a1c05] data-on:shadow-[0_0_3.5rem_-0.25rem_#ffd98a66] motion-reduce:transition-none lg:my-1 lg:[grid-column:var(--column)] lg:[grid-row:var(--row)]"
                  style={{ "--row": `${row(one.from)} / ${row(one.to)}`, "--column": places.indexOf(one.place) + 2 } as React.CSSProperties}
                >
                  <p className="pr-10 text-sm">
                    {time(one.from)} to {time(one.to)}
                    <span className="lg:sr-only">, {one.place}</span>
                  </p>
                  <h3 className="mt-0.5 pr-12 text-lg leading-snug font-semibold text-balance">
                    <button type="button" aria-pressed={on} aria-describedby={`${anchor}-${one.id}`} onClick={() => pick(one)} className="text-left outline-none after:absolute after:inset-0 after:rounded-2xl">
                      {one.title}
                    </button>
                  </h3>
                  <p className="mt-1 text-sm text-pretty">{one.text}</p>
                  <p id={`${anchor}-${one.id}`} className="mt-auto pt-2 text-sm font-medium empty:hidden">
                    {busy ? `Same time as ${busy.title}` : twin ? (picked.includes(twin.id) ? `You go at ${time(twin.from)}` : `Again at ${time(twin.from)}`) : one.with && `With ${one.with}`}
                  </p>
                  <span aria-hidden className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/14 transition-[background-color,color] duration-300 group-hover/card:bg-white/25 group-data-on/card:bg-[#2a1c05] group-data-on/card:text-[#ffd98a] motion-reduce:transition-none">
                    <Sign className="size-4.5" />
                  </span>
                </article>
              );
            })}
          </div>

          {/* What you have so far. It stays in view for as long as the schedule does. */}
          <div className={cn("sticky bottom-3 z-3 mx-3 pb-3 sm:bottom-4 sm:mx-4 sm:pb-4", !mine.length && !before && "invisible")}>
            <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-5 gap-y-2 sm:flex-nowrap rounded-2xl bg-[#fdf6e6] py-3 pr-3 pl-5 text-[#2a1c05] shadow-[0_1rem_2.5rem_-0.75rem_#05081499]">
              <div className="min-w-0 grow basis-60">
                <p className="font-semibold">
                  {mine.length ? `${mine.length} picked` : "Nothing picked"}
                  {mine.length > 0 && <span className="font-normal">, {time(mine[0].from)} to {time(Math.max(...mine.map((one) => one.to)))}</span>}
                </p>
                <p role="status" className="truncate text-sm">
                  {news}
                </p>
              </div>
              <span aria-hidden className="relative hidden h-9 w-44 shrink-0 overflow-hidden rounded-lg sm:block" style={{ background: `linear-gradient(to right, ${sky.join(", ")})` }}>
                {mine.map((one) => (
                  <span key={one.id} className="absolute inset-y-1.5 rounded-sm bg-[#ffd98a] motion-safe:transition-opacity motion-safe:duration-300 motion-safe:starting:opacity-0" style={{ left: `${(((one.from - opens) / (closes - opens)) * 100).toFixed(2)}%`, width: `calc(${(((one.to - one.from) / (closes - opens)) * 100).toFixed(2)}% - 2px)` }} />
                ))}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                {before && (
                  <button type="button" onClick={undo} className="flex h-11 items-center gap-2 rounded-full px-3.5 text-sm font-medium outline-none hover:bg-[#2a1c05]/8 focus-visible:ring-3 focus-visible:ring-[#2a1c05]/50">
                    <UndoIcon className="size-4" />
                    Undo
                  </button>
                )}
                {mine.length > 0 && (
                  <button type="button" onClick={save} className="flex h-11 items-center gap-2 rounded-full bg-[#2a1c05] px-4 text-sm font-medium text-[#fdf6e6] outline-none hover:bg-[#47330f] focus-visible:ring-3 focus-visible:ring-[#2a1c05]/50">
                    <CalendarPlusIcon className="size-4.5" />
                    Add to calendar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[84rem] px-5 py-16 sm:px-10 sm:py-24">
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Before you come</h2>
            <a href={ticket.href} className="mt-6 inline-flex h-12 items-center rounded-full bg-foreground px-6 font-semibold text-background outline-none hover:bg-foreground/85 focus-visible:ring-3 focus-visible:ring-ring/60">
              {ticket.label}
            </a>
            {ticket.note && <p className="mt-3 max-w-[30ch] text-sm text-pretty text-muted-foreground">{ticket.note}</p>}
          </div>
          <dl className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {notes.map((note) => (
              <div key={note.title}>
                <dt className="font-semibold">{note.title}</dt>
                <dd className="mt-1.5 text-pretty text-muted-foreground">{note.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
