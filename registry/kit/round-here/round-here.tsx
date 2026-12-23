"use client";

import * as React from "react";
import { ArrowUpIcon, Compass5Icon, CrosshairsIcon, DirectionsIcon, PhoneIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

type Hours = [opens: string, closes: string];

export interface RoundHerePlace {
  name: string;
  /** Latitude and longitude, as a map writes them. */
  at: [latitude: number, longitude: number];
  /** The street, or how to find the door. */
  address?: string;
  /** ["8:00", "18:00"] for every day, or seven of those with Sunday first. A day off is null. */
  hours?: Hours | (Hours | null)[];
  phone?: string;
}

export interface RoundHereProps extends Omit<React.ComponentProps<"section">, "children"> {
  places: RoundHerePlace[];
  /** Where it looks from, until somebody says where they are. */
  from: { name: string; at: [latitude: number, longitude: number] };
  heading?: string;
  /** Whose clock the hours are on, such as "Europe/Lisbon". Left out, it is the clock of whoever looks. */
  timeZone?: string;
  /** Walking speed, in meters a minute. */
  pace?: number;
  /** The names around the dial. */
  names?: boolean;
  /** Miles instead of kilometers, for places too far to walk. */
  miles?: boolean;
  /** The color of the needle. */
  needle?: string;
  /** Another moment than now, in milliseconds. */
  moment?: number;
}

const RAD = Math.PI / 180;
/** From one ring of names to the next, in pixels. */
const LINE = 17;
const POINTS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const STEPS = [1, 2, 5, 10, 15, 20, 30, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

/** How many meters it is as the crow flies, and which way, in degrees from north. */
const between = ([a, b]: RoundHerePlace["at"], [c, d]: RoundHerePlace["at"]) => {
  const [p, q, turn] = [a * RAD, c * RAD, (d - b) * RAD];
  const h = Math.sin((q - p) / 2) ** 2 + Math.cos(p) * Math.cos(q) * Math.sin(turn / 2) ** 2;
  return {
    meters: 12742000 * Math.asin(Math.sqrt(h)),
    angle: (Math.atan2(Math.sin(turn) * Math.cos(q), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(turn)) / RAD + 360) % 360,
  };
};
/** The short way round from one direction to another. */
const shortest = (turn: number) => ((((turn + 180) % 360) + 360) % 360) - 180;

/**
 * Where the names go around the dial. Each stands at its own direction: on the inner ring if there is
 * room, else on the outer one, else nowhere. The nearest places choose first.
 */
const seat = (all: { i: number; angle: number; place: RoundHerePlace }[], radius: number) => {
  const taken: { ring: number; angle: number; half: number }[] = [];
  const seats = new Map<number, number>();
  for (const { i, angle, place } of all) {
    const half = (ring: number) => (place.name.length * 7 + 14) / 2 / (radius + 8 + ring * LINE) / RAD;
    const ring = [0, 1].find((ring) => taken.every((one) => one.ring !== ring || Math.abs(shortest(one.angle - angle)) > one.half + half(ring)));
    if (ring === undefined) continue;
    taken.push({ ring, angle, half: half(ring) });
    seats.set(i, ring);
  }
  return seats;
};

const minutes = (text: string) => {
  const [hour, minute = 0] = text.split(":").map(Number);
  return hour * 60 + minute;
};
const clock = (time: number) => {
  const [hour, minute] = [Math.floor(time / 60) % 24, time % 60];
  return `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, "0")}` : ""} ${hour < 12 ? "AM" : "PM"}`;
};
/** What the door says. It looks at yesterday too, for places that stay open past midnight. */
const door = ({ hours }: RoundHerePlace, now: { day: number; minute: number }) => {
  if (!hours) return null;
  const every = typeof hours[0] === "string";
  for (let on = -1; on < 8; on++) {
    const day = (now.day + on + 7) % 7;
    const span = (every ? hours : hours[day]) as Hours | null | undefined;
    if (!span) continue;
    const [opens, shuts] = span.map(minutes);
    const wait = opens + on * 1440 - now.minute;
    const left = wait - opens + shuts + (shuts <= opens ? 1440 : 0);
    if (left <= 0) continue;
    if (wait <= 0) return { open: true, wait, text: left <= 30 ? `Closes in ${left} min` : `Open until ${clock(shuts)}` };
    const when = on === 0 ? "" : on === 1 ? " tomorrow" : ` on ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day]}`;
    return { open: false, wait, text: `Opens at ${clock(opens)}${when}` };
  }
  return { open: false, wait: Infinity, text: "Closed" };
};

const everyMinute = (tell: () => void) => {
  const wait = setInterval(tell, 5000);
  return () => clearInterval(wait);
};
const thisMinute = () => Math.floor(Date.now() / 60000);
/** What the server says. Not 0, because clocks in test tools take that for now. */
const unknown = () => 1;
const never = () => () => {};
const hasCompass = () => "DeviceOrientationEvent" in window && window.matchMedia("(pointer: coarse)").matches;

/** Finds a shop without a map: how many minutes it is, and which way. */
export function RoundHere({ places, from, heading = "Where to find us", timeZone, pace = 80, names = true, miles = false, needle = "#d8492b", moment, className, ...props }: RoundHereProps) {
  const id = React.useId();
  const field = React.useRef<HTMLDivElement>(null);
  const hand = React.useRef<SVGPathElement>(null);
  const [size, setSize] = React.useState(0);
  const [here, setHere] = React.useState<RoundHerePlace["at"] | null>(null);
  const [note, setNote] = React.useState("");
  const [asking, setAsking] = React.useState(false);
  const [onlyOpen, setOnlyOpen] = React.useState(false);
  const [facing, setFacing] = React.useState(false);
  const [turn, setTurn] = React.useState(0);
  const canTurn = React.useSyncExternalStore(never, hasCompass, () => false);
  const minute = React.useSyncExternalStore(everyMinute, thisMinute, unknown);

  const known = moment !== undefined || minute !== 1;
  const now = React.useMemo(() => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(moment ?? minute * 60000).map((part) => [part.type, part.value]));
    return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday), minute: Number(parts.hour) * 60 + Number(parts.minute) };
  }, [timeZone, moment, minute]);

  const start = here ?? from.at;
  const all = React.useMemo(() => {
    // Streets are never straight, so a walk is about a third longer than the crow's.
    const found = places.map((place, i) => ({ place, i, ...between(start, place.at) })).toSorted((a, b) => a.meters - b.meters);
    const walks = found.map(({ meters }) => (meters * 1.3) / pace);
    const onFoot = walks.at(-1)! <= 95;
    const far = onFoot ? walks : found.map(({ meters }) => meters / (miles ? 1609 : 1000));
    const most = Math.max(1, far.at(-1)!);
    const step = STEPS.find((one) => one * 3.4 > most) ?? 20000;
    const unit = onFoot ? "min" : miles ? "mi" : "km";
    return {
      unit,
      rings: [1, 2, 3].map((n) => n * step).filter((value) => value <= most * 1.02).map((value) => ({ value, at: value / most })),
      rows: found.map((one, k) => ({
        ...one,
        at: far[k] / most,
        away: far[k] < 1 ? (onFoot ? "Right here" : `${far[k].toFixed(1)} ${unit}`) : `${Math.round(far[k]).toLocaleString("en")} ${unit}`,
        way: POINTS[Math.round(one.angle / 45) % 8],
      })),
    };
  }, [places, start, pace, miles]);

  const [chosen, setChosen] = React.useState(() => all.rows[0]?.i ?? -1);
  const [hover, setHover] = React.useState(-1);
  const rows = all.rows.map((row) => ({ ...row, door: known ? door(row.place, now) : null }));
  const shown = (row: (typeof rows)[number]) => !onlyOpen || !row.door || row.door.open;
  const aim = [hover, chosen].map((one) => rows.find((row) => row.i === one && shown(row))).find(Boolean) ?? rows.find(shown);
  const first = rows.filter((row) => row.door && !row.door.open).toSorted((a, b) => a.door!.wait - b.door!.wait)[0];

  // One ring of names if they all fit on it, two if they do not.
  const [radius, seats] = React.useMemo(() => {
    const room = (rings: number) => Math.max(0, size / 2 - 6 - rings * LINE);
    if (!names || !size) return [room(0), new Map<number, number>()];
    const one = seat(all.rows, room(1));
    return Math.max(...one.values()) < 1 && one.size === all.rows.length ? [room(1), one] : [room(2), seat(all.rows, room(2))];
  }, [all, size, names]);
  /** From the middle of the dial, in pixels. The nearest is not on top of you, and the farthest not on the edge. */
  const out = (at: number) => 18 + at * (radius - 44);
  // The minutes stand where nobody else does.
  const quiet = React.useMemo(() => {
    const sorted = all.rows.map((row) => row.angle).toSorted((a, b) => a - b);
    const gaps = sorted.map((angle, k) => ({ angle, gap: (sorted[k + 1] ?? sorted[0] + 360) - angle })).toSorted((a, b) => b.gap - a.gap);
    return gaps.length ? gaps[0].angle + gaps[0].gap / 2 : 0;
  }, [all]);

  React.useEffect(() => {
    const seen = new ResizeObserver(([entry]) => setSize(entry.contentRect.width));
    seen.observe(field.current!);
    return () => seen.disconnect();
  }, []);

  // The needle has weight: it swings past, and comes back.
  const swing = React.useRef({ angle: 0, reach: 0, turning: 0, growing: 0, frame: 0 });
  const [to, reach] = [aim?.angle ?? 0, aim ? out(aim.at) / 100 : 0];
  const ready = size > 0;
  React.useEffect(() => {
    const [state, line] = [swing.current, hand.current];
    if (!line) return;
    const goal = state.angle + shortest(to - state.angle);
    const show = () => {
      line.style.rotate = `${state.angle.toFixed(2)}deg`;
      line.style.scale = `1 ${Math.max(0, state.reach).toFixed(4)}`;
    };
    const rest = () => {
      Object.assign(state, { angle: goal, reach, turning: 0, growing: 0, frame: 0 });
      show();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return rest();
    let last = performance.now();
    const tick = (time: number) => {
      for (let left = Math.min(0.3, (time - last) / 1000); left > 0; left -= 0.004) {
        const step = Math.min(left, 0.004);
        state.turning += ((goal - state.angle) * 90 - state.turning * 8) * step;
        state.growing += ((reach - state.reach) * 160 - state.growing * 22) * step;
        state.angle += state.turning * step;
        state.reach += state.growing * step;
      }
      last = time;
      if (Math.abs(goal - state.angle) + Math.abs(state.turning) / 8 + Math.abs(reach - state.reach) * 99 < 0.05) return rest();
      show();
      state.frame = requestAnimationFrame(tick);
    };
    state.frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(state.frame);
  }, [to, reach, ready]);

  React.useEffect(() => {
    if (!facing) return;
    const kind = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    let felt = false;
    const feel = (event: Event) => {
      const { alpha, webkitCompassHeading } = event as DeviceOrientationEvent & { webkitCompassHeading?: number };
      const way = webkitCompassHeading ?? (alpha === null ? null : 360 - alpha);
      if (way === null) return;
      felt = true;
      setTurn((turn) => turn + shortest(-way - (screen.orientation?.angle ?? 0) - turn));
    };
    const wait = setTimeout(() => {
      if (felt) return;
      setFacing(false);
      setNote("This device does not say which way it points.");
    }, 1500);
    window.addEventListener(kind, feel);
    return () => {
      window.removeEventListener(kind, feel);
      clearTimeout(wait);
      setTurn((turn) => Math.round(turn / 360) * 360);
    };
  }, [facing]);

  const face = async () => {
    setNote("");
    if (facing) return setFacing(false);
    const sensor = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    const answer = await sensor.requestPermission?.().catch(() => "denied");
    if (answer === "denied") return setNote("Your browser keeps the compass to itself. You can allow it in the settings of this site.");
    setFacing(true);
  };

  /** Looks from another place, and points at whatever is nearest to that one. */
  const look = (at: RoundHerePlace["at"] | null) => {
    const far = places.map((place) => between(at ?? from.at, place.at).meters);
    setHere(at);
    setChosen(far.indexOf(Math.min(...far)));
  };
  const locate = () => {
    setNote("");
    if (here) return look(null);
    if (!navigator.geolocation) return setNote("This browser cannot say where you are.");
    setAsking(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setAsking(false);
        const at: RoundHerePlace["at"] = [coords.latitude, coords.longitude];
        const away = Math.min(...places.map((place) => between(at, place.at).meters));
        // Half a world away, every arrow would point the same way.
        if (away > 300000) return setNote(`You are ${Math.round(away / (miles ? 1609 : 1000)).toLocaleString("en")} ${miles ? "miles" : "km"} away, so this still looks from ${from.name}.`);
        look(at);
      },
      ({ code }) => {
        setAsking(false);
        setNote(code === 1 ? "Your browser keeps your location to itself. You can allow it in the settings of this site." : "Could not find out where you are. Try again in a moment.");
      },
      { maximumAge: 60000, timeout: 10000 },
    );
  };

  const off = aim ? shortest(aim.angle + turn) : 0;
  const side = off < 0 ? "left" : "right";
  const told = !facing || !aim ? "" : Math.abs(off) < 12 ? "Straight ahead" : Math.abs(off) < 60 ? `A little to the ${side}` : Math.abs(off) < 145 ? `To your ${side}` : "Behind you";
  const ahead = told === "Straight ahead";
  React.useEffect(() => {
    if (ahead) navigator.vibrate?.(12);
  }, [ahead]);

  const button = "flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background [&_svg]:size-4";
  const glide = "transition-[rotate,translate,opacity] duration-700 ease-[cubic-bezier(0.3,1.1,0.4,1)] motion-reduce:transition-none";
  const turned = (angle: number) => ({ rotate: `${angle.toFixed(2)}deg` });
  /** Follows the edge of the dial, over the top or under the bottom, so that no name is upside down. */
  const arc = (ring: number, under: boolean) => {
    const far = radius + 6 + ring * LINE + (under ? 9.5 : 0);
    const [x, y] = [Math.sin(80 * RAD) * far, Math.cos(80 * RAD) * far * (under ? 1 : -1)].map((one) => one.toFixed(1));
    return `M-${x} ${y}A${far} ${far} 0 0 ${under ? 0 : 1} ${x} ${y}`;
  };

  return (
    <section aria-labelledby={id} className={cn("@container text-foreground", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 @3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @3xl:grid-rows-[auto_1fr]">
        <div className="@3xl:col-start-2">
          <h2 id={id} className="text-2xl font-semibold tracking-tight text-balance">
            {heading}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{here ? "From where you are." : `From ${from.name}.`}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={locate} disabled={asking} className={cn(button, "disabled:opacity-60")}>
              <CrosshairsIcon aria-hidden className={cn(asking && "animate-spin motion-reduce:animate-none")} />
              {here ? `Back to ${from.name}` : asking ? "Looking for you" : "Use my location"}
            </button>
            <button type="button" aria-pressed={onlyOpen} onClick={() => setOnlyOpen(!onlyOpen)} className={button}>
              Open now
            </button>
          </div>
          <p role="status" className="mt-3 text-sm text-foreground/75 empty:hidden">
            {note}
          </p>
        </div>

        <div className="mt-3 flex flex-col items-center @3xl:sticky @3xl:top-6 @3xl:col-start-1 @3xl:row-span-2 @3xl:row-start-1 @3xl:mt-0 @3xl:self-start">
          <div ref={field} aria-hidden className="aspect-square w-full max-w-lg select-none">
            {ready && (
              <svg viewBox={[-size / 2, -size / 2, size, size].join(" ")} className="size-full overflow-visible transition-opacity duration-500 starting:opacity-0 motion-reduce:transition-none" fill="none" fontWeight={500}>
                <defs>
                  <radialGradient id={`${id}beam`} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={radius}>
                    <stop stopColor="currentColor" stopOpacity={0.22} />
                    <stop offset={1} stopColor="currentColor" stopOpacity={0} />
                  </radialGradient>
                </defs>
                <circle r={radius} className="fill-card stroke-border" />
                {facing && <path d={`M0 0L${(-Math.sin(26 * RAD) * radius).toFixed(1)} ${(-Math.cos(26 * RAD) * radius).toFixed(1)}A${radius} ${radius} 0 0 1 ${(Math.sin(26 * RAD) * radius).toFixed(1)} ${(-Math.cos(26 * RAD) * radius).toFixed(1)}Z`} fill={`url(#${id}beam)`} />}
                <g className="transition-[rotate] duration-200 ease-linear motion-reduce:transition-none" style={turned(turn)}>
                  <circle r={radius - 7} pathLength={360} strokeWidth={5} strokeDasharray="0.7 4.3" strokeDashoffset={0.35} className="stroke-foreground/35" />
                  {all.rings.map(({ value, at }) => (
                    <circle key={value} r={out(at)} className="fill-foreground/3 stroke-foreground/12" />
                  ))}
                  {all.rings.map(({ value, at }, k) => (
                    <g key={value} className={glide} style={turned(quiet)}>
                      <text y={-out(at)} className="fill-foreground/70 text-[11px] [paint-order:stroke]" stroke={`color-mix(in oklab, var(--card), var(--foreground) ${(all.rings.length - k) * 3 - 1.5}%)`} strokeWidth={6} strokeLinejoin="round" textAnchor="middle" dominantBaseline="central" style={{ ...turned(-quiet - turn), transformOrigin: `0 ${-out(at)}px` }}>
                        {value} {all.unit}
                      </text>
                    </g>
                  ))}
                  {["N", "E", "S", "W"].map((letter, k) => (
                    <g key={letter} style={turned(k * 90)}>
                      <text y={-radius + 8} className={cn("stroke-card text-[11px] font-semibold [paint-order:stroke]", k ? "fill-foreground/70" : "fill-foreground")} strokeWidth={8} strokeLinejoin="round" textAnchor="middle" dominantBaseline="central" style={{ ...turned(-k * 90 - turn), transformOrigin: `0 ${-radius + 8}px` }}>
                        {letter}
                      </text>
                    </g>
                  ))}

                  {rows.map((row) => {
                    const ring = seats.get(row.i);
                    if (ring === undefined) return null;
                    const under = Math.abs(shortest(row.angle + turn)) > 92;
                    return (
                      <g key={row.i} className={cn(glide, !shown(row) && "opacity-0")} style={turned(row.angle - (under ? 180 : 0))}>
                        <path id={`${id}${row.i}arc`} d={arc(ring, under)} />
                        <text className={cn("text-[13px] transition-[fill]", aim?.i === row.i ? "fill-foreground font-semibold" : "fill-muted-foreground")}>
                          <textPath href={`#${id}${row.i}arc`} startOffset="50%" textAnchor="middle">
                            {row.place.name}
                          </textPath>
                        </text>
                      </g>
                    );
                  })}

                  <path ref={hand} d="M0-100 4.5 0a4.5 4.5 0 0 1-9 0Z" fill={needle} />
                  {rows.map((row) => (
                    <g key={row.i} className={cn(glide, !shown(row) && "pointer-events-none opacity-0")} style={turned(row.angle)}>
                      <g className={cn(glide, "cursor-pointer")} style={{ translate: `0 ${(-out(row.at)).toFixed(1)}px` }} onClick={() => setChosen(row.i)} onPointerEnter={(event) => event.pointerType === "mouse" && setHover(row.i)} onPointerLeave={() => setHover(-1)}>
                        <circle r={17} fill="transparent" />
                        <circle r={aim?.i === row.i ? 11 : 0} fillOpacity={0.22} fill={needle} className="transition-[r] duration-300 motion-reduce:transition-none" />
                        <circle r={5.5} strokeWidth={2} className={cn("transition-[fill,stroke]", row.door?.open === false ? "fill-card stroke-foreground/60" : "fill-foreground stroke-card")} style={aim?.i === row.i ? { stroke: needle, fill: row.door?.open === false ? undefined : needle } : undefined} />
                      </g>
                    </g>
                  ))}
                  <circle r={7} fill={needle} strokeWidth={3} className="stroke-card" />
                </g>
              </svg>
            )}
          </div>
          <div className="mt-3 min-h-12 text-center">
            <p aria-hidden className="text-lg font-semibold tracking-tight">
              {aim?.place.name}
            </p>
            <p role="status" className="text-sm text-foreground/75">
              {told || (aim && <span aria-hidden>{`${aim.away}, ${aim.way}`}</span>)}
            </p>
          </div>
          {canTurn && (
            <button type="button" aria-pressed={facing} onClick={face} className={cn(button, "mt-3")}>
              <Compass5Icon aria-hidden />
              Turn with me
            </button>
          )}
        </div>

        <div className="mt-4 @3xl:col-start-2">
          <ul className="-mb-px">
            {rows.map((row) => (
              <li key={row.i} inert={!shown(row)} className={cn("grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none", shown(row) ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                <div className="min-h-0 overflow-clip border-b" onPointerEnter={(event) => event.pointerType === "mouse" && setHover(row.i)} onPointerLeave={() => setHover(-1)}>
                  <button
                    type="button"
                    aria-expanded={chosen === row.i}
                    aria-controls={`${id}${row.i}`}
                    onClick={() => setChosen(chosen === row.i ? -1 : row.i)}
                    onFocus={(event) => event.currentTarget.matches(":focus-visible") && setHover(row.i)}
                    onBlur={() => setHover(-1)}
                    className="group/row flex w-full cursor-pointer items-center gap-3 rounded-md py-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-muted transition-colors [&_svg]:size-4", aim?.i === row.i && "text-white")} style={aim?.i === row.i ? { background: needle } : undefined}>
                      <ArrowUpIcon aria-hidden className="transition-[rotate] duration-300 motion-reduce:transition-none" style={{ rotate: `${(row.angle + turn).toFixed(1)}deg` }} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{row.place.name}</span>
                      <span className="block text-sm text-muted-foreground">
                        {row.away}, {row.way}
                      </span>
                    </span>
                    {row.door && (
                      <span className="flex max-w-1/2 shrink-0 items-center gap-2 text-right text-sm text-foreground/75">
                        {row.door.text}
                        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", row.door.open ? "bg-emerald-600 dark:bg-emerald-400" : "border-[1.5px] border-foreground/40")} />
                      </span>
                    )}
                  </button>
                  <div id={`${id}${row.i}`} inert={chosen !== row.i} className={cn("grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none", chosen === row.i ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                    <div className="min-h-0 overflow-clip pl-12">
                      {row.place.address && <p className="text-sm text-foreground/75">{row.place.address}</p>}
                      <div className="mt-1 -ml-2.5 flex flex-wrap pb-3">
                        {[
                          { text: "Directions", icon: <DirectionsIcon aria-hidden />, href: `https://www.google.com/maps/dir/?api=1&destination=${row.place.at.join(",")}${all.unit === "min" ? "&travelmode=walking" : ""}` },
                          ...(row.place.phone ? [{ text: "Call", icon: <PhoneIcon aria-hidden />, href: `tel:${row.place.phone.replace(/[^+\d]/g, "")}` }] : []),
                        ].map(({ text, icon, href }) => (
                          <a key={text} href={href} {...(text === "Directions" && { target: "_blank", rel: "noreferrer" })} aria-label={`${text}: ${row.place.name}`} className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4">
                            {icon}
                            {text}
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {onlyOpen && known && !rows.some(shown) && (
            <p className="text-sm text-foreground/75">
              Nothing is open right now.{first && first.door!.wait < Infinity && ` ${first.place.name} is first: it ${first.door!.text.replace("Opens", "opens")}.`}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
