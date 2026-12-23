"use client";

import * as React from "react";
import { CircleCheckIcon, UndoIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Worker {
  id: string;
  name: string;
  /** Today's shift in hours of the day: 9 is 9 AM, 13.5 is half past one. Leave both out for somebody who is off. */
  from?: number;
  to?: number;
  /** Hours this week, without today. */
  hours?: number;
  /** When they could work today at all. The whole day if you leave it out. */
  free?: [number, number];
  /** Why they are not coming, such as `Sick`. Their shift stays on the plan as the hole it leaves. */
  out?: string;
}

export interface CoverForMeProps extends React.ComponentProps<"section"> {
  people?: Worker[];
  defaultPeople?: Worker[];
  onPeopleChange?: (people: Worker[]) => void;
  /** How many people it takes, by time of day. The first one starts when you open, the last one ends when you close. */
  needs: { from: number; to: number; count: number }[];
  /** Hours a week before it counts as overtime. */
  most?: number;
  /** Sends the question, and tells whether they will do it. Leave it out and everybody says yes. */
  onAsk?: (who: Worker, shift: { from: number; to: number }) => Promise<boolean>;
  /** Language for the times. */
  locale?: string;
}

type Gap = { from: number; to: number; short: number };
type Offer = { id: string; name: string; from: number; to: number; was?: [number, number]; covers: [number, number]; all: boolean; hours: number; over: number };

const STEP = 0.5;
/** Nobody comes in for less than this. */
const LEAST = 3;

const works = (one: Worker, at: number) => !one.out && one.from !== undefined && one.to !== undefined && at >= one.from && at < one.to;
const length = (one: Worker) => (one.out || one.from === undefined || one.to === undefined ? 0 : one.to - one.from);
const steps = (from: number, to: number) => Array.from({ length: Math.round((to - from) / STEP) }, (_, i) => from + i * STEP);
const count = (value: number) => `${Number(value.toFixed(1))} h`;

/** Every stretch of the day with fewer people than it takes. */
function findGaps(people: Worker[], needs: CoverForMeProps["needs"]) {
  const found: Gap[] = [];
  for (const need of needs)
    for (const at of steps(need.from, need.to)) {
      const short = need.count - people.filter((one) => works(one, at)).length;
      const last = found.at(-1);
      if (short <= 0) continue;
      if (last?.to === at) [last.to, last.short] = [at + STEP, Math.max(last.short, short)];
      else found.push({ from: at, to: at + STEP, short });
    }
  return found;
}

/** Who could do something about it, the easiest first. */
function findOffers(people: Worker[], gap: Gap, day: [number, number], most: number) {
  const offers = people.flatMap((one): (Offer & { score: number })[] => {
    if (one.out) return [];
    const [can, until] = [Math.max(day[0], one.free?.[0] ?? day[0]), Math.min(day[1], one.free?.[1] ?? day[1])];
    const make = (from: number, to: number): (Offer & { score: number })[] => {
      const added = steps(from, to).filter((at) => !works(one, at));
      const useful = added.filter((at) => at >= gap.from && at < gap.to);
      if (useful.length < 2) return [];
      const hours = (one.hours ?? 0) + to - from;
      const over = Math.max(0, hours - most);
      const share = (useful.length * STEP) / (gap.to - gap.from);
      return [{ id: one.id, name: one.name, from, to, was: length(one) ? [one.from!, one.to!] : undefined, covers: [useful[0], useful.at(-1)! + STEP], all: share === 1, hours, over, score: share - over * 0.12 - (added.length - useful.length) * STEP * 0.12 - hours * 0.004 }];
    };
    if (!length(one)) {
      let [from, to] = [Math.max(gap.from, can), Math.min(gap.to, until)];
      if (to - from < LEAST) [from, to] = [Math.max(can, Math.min(from, until - LEAST)), Math.min(until, Math.max(to, can + LEAST, from + LEAST))];
      return to - from < LEAST ? [] : make(from, to);
    }
    return [...(one.from! > gap.from ? make(Math.max(can, gap.from), one.to!) : []), ...(one.to! < gap.to ? make(one.from!, Math.min(until, gap.to)) : [])];
  });
  return offers.toSorted((a, b) => b.score - a.score);
}

/** The start or the end of a shift. Drag it, or use the arrow keys. */
function Edge({ side, name, value, least, most, text, onMove, onGrab }: { side: "start" | "end"; name: string; value: number; least: number; most: number; text: string; onMove: (event: { clientX: number } | number) => void; onGrab: () => void }) {
  return (
    <span
      role="slider"
      tabIndex={0}
      aria-label={`${name}, ${side} of the shift`}
      aria-valuemin={least}
      aria-valuemax={most}
      aria-valuenow={value}
      aria-valuetext={text}
      onPointerDown={(event) => {
        if (event.button) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        onGrab();
      }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && onMove(event)}
      onKeyDown={(event) => {
        const by = { ArrowLeft: -STEP, ArrowDown: -STEP, ArrowRight: STEP, ArrowUp: STEP }[event.key];
        if (!by) return;
        event.preventDefault();
        onGrab();
        onMove(value + by);
      }}
      className={cn("group/edge absolute inset-y-0 z-1 flex w-6 cursor-ew-resize touch-none items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/60", side === "start" ? "-left-1 justify-start pl-2.5" : "-right-1 justify-end pr-2.5")}
    >
      <span className="h-4 w-0.75 rounded-full bg-current opacity-35 group-hover/edge:opacity-80 group-focus-visible/edge:opacity-80" />
    </span>
  );
}

/** Shows which hours are short of people, and who could fill them. */
export function CoverForMe({ people: given, defaultPeople, onPeopleChange, needs, most = 40, onAsk, locale = "en-US", className, ...props }: CoverForMeProps) {
  const [own, setOwn] = React.useState(defaultPeople ?? []);
  const people = given ?? own;
  const [past, setPast] = React.useState<Worker[][]>([]);
  const [picked, setPicked] = React.useState<number>();
  const [look, setLook] = React.useState<Offer>();
  const [asked, setAsked] = React.useState<Offer>();
  const [refused, setRefused] = React.useState<string[]>([]);
  const [news, setNews] = React.useState("");
  const track = React.useRef<HTMLDivElement>(null);
  const latest = React.useRef(people);
  React.useEffect(() => {
    latest.current = people;
  });
  const title = React.useId();

  const day: [number, number] = [needs[0].from, needs.at(-1)!.to];
  const place = (at: number) => `${(((at - day[0]) / (day[1] - day[0])) * 100).toFixed(3)}%`;
  const span = (from: number, to: number) => ({ left: place(from), width: `${(((to - from) / (day[1] - day[0])) * 100).toFixed(3)}%` });
  const time = (at: number) =>
    new Intl.DateTimeFormat(locale, { hour: "numeric", minute: at % 1 ? "2-digit" : undefined, timeZone: "UTC" })
      .format(Date.UTC(2000, 0, 1, 0, at * 60))
      .replace(/\s/g, " ");
  const until = (from: number, to: number) => `${time(from)} to ${time(to)}`;

  const change = (next: Worker[]) => {
    latest.current = next;
    setOwn(next);
    onPeopleChange?.(next);
  };
  const remember = () => {
    // Read it now: by the time React runs the updater, the plan has already changed.
    const now = latest.current;
    setPast((all) => [...all.slice(-19), now]);
  };

  const gaps = findGaps(people, needs);
  const gap = gaps.find((one) => picked !== undefined && picked >= one.from && picked < one.to) ?? gaps.toSorted((a, b) => (b.to - b.from) * b.short - (a.to - a.from) * a.short)[0];
  const offers = gap ? findOffers(people, gap, day, most) : [];
  // Each of them once, with the better of what they could do.
  const best = offers.filter((one, i) => offers.findIndex((other) => other.id === one.id) === i);
  // Somebody who said no keeps their place, so that no other button jumps under the pointer.
  const list = best.filter((one, i) => best.slice(0, i).filter((other) => !refused.includes(other.id)).length < 4);
  const maybe = asked ?? look;
  const after = maybe ? people.map((one) => (one.id === maybe.id ? { ...one, from: maybe.from, to: maybe.to } : one)) : people;

  const ask = async (offer: Offer) => {
    if (asked) return;
    const who = people.find((one) => one.id === offer.id)!;
    setAsked(offer);
    setNews(`Asking ${who.name}.`);
    const yes = onAsk ? await onAsk(who, { from: offer.from, to: offer.to }).catch(() => false) : true;
    setAsked(undefined);
    setLook(undefined);
    if (!yes) {
      setRefused((all) => [...all, who.id]);
      setNews(`${who.name} cannot.`);
      return;
    }
    remember();
    const next = latest.current.map((one) => (one.id === who.id ? { ...one, from: offer.from, to: offer.to } : one));
    change(next);
    const left = findGaps(next, needs);
    setNews(`${who.name} will do it. ${left.length ? `Still short ${left.map((one) => until(one.from, one.to)).join(" and ")}.` : "Every hour is covered."}`);
  };
  const undo = () => {
    const before = past.at(-1);
    if (!before) return;
    setPast(past.slice(0, -1));
    change(before);
    setNews("Undone.");
  };
  const drag = (one: Worker, side: "from" | "to") => (to: { clientX: number } | number) => {
    const box = track.current!.getBoundingClientRect();
    const at = typeof to === "number" ? to : Math.round((day[0] + ((to.clientX - box.left) / box.width) * (day[1] - day[0])) / STEP) * STEP;
    const [low, high] = one.free ?? day;
    const next = side === "from" ? Math.min(one.to! - 1, Math.max(low, day[0], at)) : Math.max(one.from! + 1, Math.min(high, day[1], at));
    if (next !== one[side]) change(latest.current.map((other) => (other.id === one.id ? { ...other, [side]: next } : other)));
  };

  const columns = "@2xl:grid @2xl:grid-cols-[4.5rem_minmax(0,1fr)] @2xl:gap-x-3 @4xl:grid-cols-[6rem_minmax(0,1fr)]";
  const hours = day[1] - day[0];
  const marks = Array.from({ length: Math.floor(hours / (hours > 9 ? 2 : 1)) + 1 }, (_, i) => day[0] + i * (hours > 9 ? 2 : 1));

  return (
    <section className={cn("@container [--hole:#d9480f] [--hole-text:#ac390a] [--on:#5f9c79] [--shift:#d3e6d9] [--shift-text:#173d2a] dark:[--hole:#ff8a57] dark:[--hole-text:#ff9a6c] dark:[--on:#5b9b77] dark:[--shift:#27402f] dark:[--shift-text:#d5eddd]", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 @3xl:grid-cols-[minmax(0,1fr)_17rem] @3xl:grid-rows-[auto_1fr] @3xl:gap-y-2.5 @4xl:gap-x-12">
        <div className="min-w-0">
          {/* How many are there, half hour by half hour. */}
          <div className={columns}>
            <span className="hidden self-end pb-px text-sm leading-5 text-muted-foreground @2xl:block">On the floor</span>
            <div className="relative isolate pt-8">
              {gap && <span aria-hidden className="absolute inset-y-0 -z-1 rounded-lg bg-(--hole)/9 motion-safe:transition-[left,width] motion-safe:duration-300" style={span(gap.from, gap.to)} />}
              <div aria-hidden className="grid items-end" style={{ gridTemplateColumns: `repeat(${Math.round(hours / STEP)}, minmax(0, 1fr))` }}>
                {needs.flatMap((need) =>
                  steps(need.from, need.to).map((at) => {
                    const now = people.filter((one) => works(one, at)).length;
                    const then = after.filter((one) => works(one, at)).length;
                    return (
                      <span key={at} className="flex flex-col-reverse gap-0.5 px-px">
                        {Array.from({ length: Math.max(need.count, now, then) }, (_, i) => (
                          <span
                            key={i}
                            className={cn(
                              "h-5 rounded-sm border border-transparent motion-safe:transition-[background-color,border-color] motion-safe:duration-300",
                              i < now ? (i < need.count ? "bg-(--on)" : "bg-(--on)/40") : i < then ? "border-dashed border-(--on) bg-(--on)/25" : "border-(--hole)/70 bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--hole)_55%,transparent)_0_1.5px,transparent_1.5px_5px)]",
                            )}
                          />
                        ))}
                      </span>
                    );
                  }),
                )}
              </div>
              {gaps.map((one) => (
                <button
                  key={one.from}
                  type="button"
                  aria-pressed={one === gap}
                  onClick={() => setPicked(one.from)}
                  className="absolute inset-y-0 flex justify-center rounded-lg pt-1 text-sm font-semibold whitespace-nowrap text-(--hole-text) outline-none focus-visible:ring-3 focus-visible:ring-ring/60 not-aria-pressed:hover:underline"
                  style={span(one.from, one.to)}
                >
                  <span className="sr-only">{until(one.from, one.to)}: </span>
                  {one.short} short
                </button>
              ))}
            </div>
          </div>
          <div aria-hidden className={cn(columns, "mt-1.5 text-xs text-muted-foreground")}>
            <span className="hidden @2xl:block" />
            <div ref={track} className="relative h-5">
              {marks.map((at) => (
                <span key={at} className={cn("absolute whitespace-nowrap", at === day[0] ? "" : at === day[1] ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: place(at) }}>
                  {time(at)}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* On a phone this sits right under the chart, so that you see the hole close when you ask. */}
        <div className="flex min-w-0 flex-col @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1">
          {gap ? (
            <>
              <p id={title} className="text-lg leading-snug font-semibold text-balance">
                Who can cover {until(gap.from, gap.to)}?
              </p>
              <ul aria-labelledby={title} className="-mx-3 mt-3 grid gap-1" onPointerLeave={() => setLook(undefined)}>
                {list.map((one) => {
                  const no = refused.includes(one.id);
                  const waits = asked?.id === one.id;
                  return (
                    <li key={one.id} onPointerEnter={() => !no && setLook(one)} onFocus={() => !no && setLook(one)} onBlur={() => setLook(undefined)} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-muted/70", no && "opacity-60")}>
                      <span className="min-w-0 grow">
                        <span className="font-medium">{one.name}</span>
                        <span className="block text-sm text-pretty">{one.was ? (one.from < one.was[0] ? `Starts at ${time(one.from)}, not ${time(one.was[0])}` : `Stays until ${time(one.to)}, not ${time(one.was[1])}`) : `Comes in, ${until(one.from, one.to)}`}</span>
                        <span className={cn("block text-sm", one.over ? "font-medium text-(--hole-text)" : "text-muted-foreground")}>
                          {count(one.hours)} this week{one.over > 0 && `, ${count(one.over)} over`}
                        </span>
                      </span>
                      {no ? (
                        <span className="shrink-0 text-sm">Said no</span>
                      ) : (
                        <button
                          type="button"
                          aria-label={waits ? `Asking ${one.name}` : `Ask ${one.name}`}
                          aria-disabled={!!asked}
                          onClick={() => ask(one)}
                          className="h-11 shrink-0 rounded-full bg-foreground px-4 text-sm font-medium text-background outline-none hover:bg-foreground/85 focus-visible:ring-3 focus-visible:ring-ring/60 aria-disabled:bg-foreground/10 aria-disabled:text-foreground/70"
                        >
                          {waits ? "Asking" : "Ask"}
                        </button>
                      )}
                    </li>
                  );
                })}
                {!list.length && <li className="px-3 text-muted-foreground">Nobody is free for that.</li>}
              </ul>
            </>
          ) : (
            <div className="motion-safe:transition-opacity motion-safe:duration-500 motion-safe:starting:opacity-0">
              <CircleCheckIcon className="size-8 text-(--on)" />
              <p className="mt-3 text-lg leading-snug font-semibold">Every hour is covered.</p>
              <p className="mt-1 text-pretty text-muted-foreground">
                {count(people.reduce((sum, one) => sum + length(one), 0))} of work, by {people.filter((one) => length(one)).length} people.
              </p>
            </div>
          )}
          {!!past.length && (
            <button type="button" onClick={undo} className="mt-3 -ml-3 flex h-11 items-center gap-2 self-start rounded-full px-3 text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60">
              <UndoIcon className="size-4" />
              Undo
            </button>
          )}
          <p role="status" className="sr-only">
            {news}
          </p>
        </div>

        <ul className="grid min-w-0 content-start gap-y-3 @2xl:gap-y-1.5 @3xl:col-start-1">
          {people.map((one) => {
            const here = length(one) > 0;
            const ghost = maybe?.id === one.id ? maybe : undefined;
            const left = place(one.from ?? day[0]);
            return (
              <li key={one.id} className={cn(columns, "items-center")}>
                <span className={cn("mb-1 flex items-baseline gap-2 font-medium @2xl:mb-0", !here && "text-muted-foreground")}>
                  {one.name}
                  <span className="text-sm font-normal text-muted-foreground @2xl:hidden">{one.out ?? (here ? until(one.from!, one.to!) : "Off today")}</span>
                </span>
                <span className="relative block h-10 rounded-lg bg-muted/60 dark:bg-muted/40">
                  {ghost && <span className={cn("absolute inset-y-px rounded-lg border-2 border-dashed border-(--on) bg-(--on)/15", asked && "motion-safe:animate-pulse")} style={span(ghost.from, ghost.to)} />}
                  {one.out && one.from !== undefined && one.to !== undefined && (
                    <span className="absolute inset-y-0 flex items-center rounded-lg border border-dashed border-muted-foreground/60 px-3 text-sm text-muted-foreground" style={span(one.from, one.to)}>
                      <span className="hidden truncate @2xl:block">{one.out}</span>
                    </span>
                  )}
                  {!here && !one.out && !ghost && <span className="absolute inset-y-0 left-3 hidden items-center text-sm text-muted-foreground @2xl:flex">Off today</span>}
                  {here && (
                    <span className="absolute inset-y-0 flex items-center rounded-lg bg-(--shift) px-4 text-sm text-(--shift-text) motion-safe:transition-[left,width] motion-safe:duration-200 motion-safe:ease-out" style={{ ...span(one.from!, one.to!), left }}>
                      <span className="hidden truncate px-1 @2xl:block">{until(one.from!, one.to!)}</span>
                      <Edge side="start" name={one.name} value={one.from!} least={Math.max(day[0], one.free?.[0] ?? day[0])} most={one.to! - 1} text={time(one.from!)} onGrab={remember} onMove={drag(one, "from")} />
                      <Edge side="end" name={one.name} value={one.to!} least={one.from! + 1} most={Math.min(day[1], one.free?.[1] ?? day[1])} text={time(one.to!)} onGrab={remember} onMove={drag(one, "to")} />
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
