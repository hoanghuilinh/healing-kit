"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface GoodSeatsZone {
  name: string;
  price: number;
  /** Names of the rows it is made of. */
  rows: string[];
  color?: string;
}
export interface GoodSeatsChoice {
  row: string;
  /** Seat numbers, from left to right. */
  seats: number[];
  zone: string;
  total: number;
}

export interface GoodSeatsProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  /** The hall, from the stage to the back. Every letter is a place: "o" is free, "x" is taken, a space is an aisle. */
  hall: { name: string; plan: string }[];
  zones: GoodSeatsZone[];
  /** A picture of what is on the stage. */
  scene: string;
  /** How many people to begin with. */
  people?: number;
  most?: number;
  format?: (price: number) => string;
  /** On the button. */
  action?: string;
  onChoose?: (choice: GoodSeatsChoice) => void;
}

interface Seat {
  row: number;
  no: number;
  x: number;
  y: number;
  turn: number;
  free: boolean;
}
interface Group {
  id: string;
  row: number;
  seats: Seat[];
  x: number;
  y: number;
  zone: number;
}
const colors = ["#00958c", "#ee6832", "#4f74d9", "#b4508e"];
/** A seat is 10 wide and a row 13 deep. The rows bend around a point far behind the stage. */
const bend = 190;
const metre = 0.055;

/** Where every seat stands, and which neighbours are still free together. */
function layout(hall: GoodSeatsProps["hall"]) {
  let [wide, deep] = [0, 0];
  const spot = (row: number, i: number) => {
    const around = bend + row * 13;
    const angle = ((i - (hall[row].plan.length - 1) / 2) * 10) / around;
    const [x, y] = [Math.sin(angle) * around, Math.cos(angle) * around - bend];
    [wide, deep] = [Math.max(wide, Math.abs(x)), Math.max(deep, y)];
    return { x, y, turn: (-angle * 180) / Math.PI };
  };
  const seats = hall.map(({ plan }, row) => {
    let no = 0;
    return [...plan].map((letter, i): Seat | null => (letter === " " ? null : { row, no: ++no, free: letter !== "x", ...spot(row, i) }));
  });
  const signs = hall.map(({ plan }, row) => [spot(row, -1.15), spot(row, plan.length + 0.15)]);
  return { seats, signs, wide: wide + 6, deep: deep + 8 };
}
const together = (seats: (Seat | null)[][], count: number, zoneOf: (row: number) => number) =>
  seats.flatMap((line, row) =>
    line.flatMap((_, i): Group[] => {
      const group = line.slice(i, i + count);
      if (group.length < count || group.some((seat) => !seat?.free)) return [];
      const all = group as Seat[];
      return [{ id: `${row}-${all[0].no}`, row, seats: all, x: (all[0].x + all.at(-1)!.x) / 2, y: (all[0].y + all.at(-1)!.y) / 2, zone: zoneOf(row) }];
    }),
  );
const list = (numbers: number[]) => (numbers.length > 1 ? `seats ${numbers[0]} ${numbers.length > 2 ? "to" : "and"} ${numbers.at(-1)}` : `seat ${numbers[0]}`);

interface Eyes {
  x: number;
  up: number;
  back: number;
}
/** Where your eyes are in the hall, in metres: to the side, up, and away from the stage. The floor rises towards the back. */
const eyes = (group: { x: number; row: number }): Eyes => ({ x: group.x * metre, up: 1.2 + group.row * 0.17, back: 3.4 + group.row * 0.95 });
/** They look at the middle of the scene. */
const gaze = ({ x, up, back }: Eyes) => [Math.atan2(-x, back + 2), Math.atan2(2.9 - up, Math.hypot(x, back + 2))];
const u = (metres: number) => `${(metres * 10).toFixed(2)}cqw`;
const lens = 0.98;
const camera = (from: Eyes) => {
  const [side, height] = gaze(from).map((angle) => `${((angle * 180) / Math.PI).toFixed(2)}deg`);
  return `translateZ(${lens * 100}cqw) rotateX(${height}) rotateY(${side}) translate3d(${u(-from.x)},${u(from.up)},${u(-from.back)})`;
};

/** The people in the rows ahead, drawn through the same lens. */
function audience(paper: HTMLCanvasElement, from: Eyes, rows: number) {
  const pen = paper.getContext("2d")!;
  const [w, h] = [paper.width, paper.height];
  const [side, height] = gaze(from);
  const [cs, ss, ch, sh] = [Math.cos(side), Math.sin(side), Math.cos(height), Math.sin(height)];
  pen.clearRect(0, 0, w, h);
  for (let row = 0; row < rows; row++) {
    const seat = eyes({ x: 0, row });
    const near = from.back - seat.back;
    if (near < 0.3) break;
    const shade = 15 + Math.min(12, near * 1.3);
    pen.fillStyle = `rgb(${shade} ${shade * 0.94} ${shade * 1.1})`;
    // The ones right in front of you are too close to be sharp.
    if ("filter" in pen) pen.filter = near < 2.4 ? `blur(${((w * 0.006) / near).toFixed(1)}px)` : "none";
    for (let i = -16; i <= 16; i++) {
      const [x, y, z] = [i * 0.55 + (row % 2 ? 0.28 : 0) - from.x, from.up - seat.up + 0.03, -near];
      const [x1, z1] = [x * cs + z * ss, z * cs - x * ss];
      const deep = -(y * sh + z1 * ch);
      if (deep < 0.3) continue;
      const size = (lens * w) / deep;
      const [left, top] = [w / 2 + x1 * size, h / 2 + (y * ch - z1 * sh) * size];
      if (left < -size || left > w + size || top > h + size) continue;
      pen.beginPath();
      pen.ellipse(left, top, 0.1 * size, 0.135 * size, 0, 0, 7);
      pen.ellipse(left, top + 0.44 * size, 0.24 * size, 0.27 * size, 0, 0, 7);
      pen.rect(left - 0.28 * size, top + 0.42 * size, 0.56 * size, 2 * size);
      pen.fill();
    }
  }
}

/** The stage as you see it from that seat. Everything stands at its real distance, and only your eyes move. */
function Outlook({ from, rows, scene }: { from: { x: number; row: number }; rows: number; scene: string }) {
  const stage = React.useRef<HTMLDivElement>(null);
  const people = React.useRef<HTMLCanvasElement>(null);
  const { x, up, back } = eyes(from);
  const now = React.useRef<Eyes>(null);
  const [first] = React.useState(() => camera({ x, up, back }));
  React.useEffect(() => {
    const [planes, paper] = [[...stage.current!.children] as HTMLElement[], people.current!];
    const to = { x, up, back };
    const start = now.current ?? to;
    const look = (at: Eyes) => {
      now.current = at;
      for (const plane of planes) plane.style.transform = `${camera(at)} ${plane.dataset.place}`;
      audience(paper, at, rows);
    };
    let [frame, since] = [0, 0];
    const step = (time: number) => {
      since ||= time;
      const part = Math.min(1, (time - since) / 620);
      const move = 1 - (1 - part) ** 4;
      const mix = (key: keyof Eyes) => start[key] + (to[key] - start[key]) * move;
      look({ x: mix("x"), up: mix("up"), back: mix("back") });
      if (part < 1) frame = requestAnimationFrame(step);
    };
    if (start === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) look(to);
    else frame = requestAnimationFrame(step);
    const size = new ResizeObserver(() => {
      const dots = Math.min(2, window.devicePixelRatio);
      [paper.width, paper.height] = [paper.clientWidth * dots, paper.clientHeight * dots];
      audience(paper, now.current ?? to, rows);
    });
    size.observe(paper);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
    };
  }, [x, up, back, rows]);

  /** A flat piece of the set: how wide and high, then where its middle is. */
  const plane = (width: number, height: number, left: number, top: number, away: number, turn = "") => {
    const place = `translate3d(${u(left)},${u(-top)},${u(away)}) ${turn}`;
    return { "data-place": place, style: { width: u(width), height: u(height), left: `calc(50% - ${u(width / 2)})`, top: `calc(50% - ${u(height / 2)})`, transform: `${first} ${place}` } };
  };
  const cloth = "absolute bg-[repeating-linear-gradient(90deg,#5e1620_0_1.6cqw,#8b2430_2.6cqw,#3c0d14_4.4cqw)]";
  const wall = "absolute bg-[#0d0c10]";
  return (
    <div aria-hidden className="@container-[size] absolute inset-0 overflow-hidden bg-[#070709]">
      {/* From the back to the front, so nothing has to be sorted. */}
      <div ref={stage} className="absolute inset-0" style={{ perspective: `${lens * 100}cqw` }}>
        <img src={scene} alt="" className="absolute max-w-none object-cover" {...plane(18, 9.4, 0, 4.7, -4.5)} />
        <div className="absolute bg-[linear-gradient(#6b4a33,#3a261a)]" {...plane(12, 4.5, 0, 0.9, -2.25, "rotateX(90deg)")} />
        <div className="absolute bg-[linear-gradient(#2b1c13,#0c0806)]" {...plane(12, 0.92, 0, 0.45, 0)} />
        <div className={cloth} {...plane(2.2, 6, -4.6, 3.88, -0.3)} />
        <div className={cloth} {...plane(2.2, 6, 4.6, 3.88, -0.3)} />
        <div className={cloth} {...plane(12, 1.1, 0, 6.3, -0.2)} />
        <div className={wall} {...plane(12, 16, -11.4, 4, 0)} />
        <div className={wall} {...plane(12, 16, 11.4, 4, 0)} />
        <div className={wall} {...plane(12, 6, 0, 9.7, 0)} />
      </div>
      <canvas ref={people} className="absolute inset-0 size-full" />
      <div className="absolute inset-0 bg-[radial-gradient(90%_90%_at_50%_45%,transparent_50%,#0009)]" />
    </div>
  );
}

/** Seats for a hall. Say how many you are, move over the map, and see the stage from right there before you choose. */
export function GoodSeats({ hall, zones, scene, people = 2, most = 6, format = (price) => `€${price}`, action = "Take these seats", onChoose, className, ...props }: GoodSeatsProps) {
  const id = React.useId();
  const [own, setOwn] = React.useState<number>();
  const [only, setOnly] = React.useState(-1);
  const [aim, setAim] = React.useState<Group | null>(null);
  const [picked, setPicked] = React.useState<Group | null>(null);
  const map = React.useRef<SVGSVGElement>(null);

  const count = own ?? people;
  const { seats, signs, wide, deep } = React.useMemo(() => layout(hall), [hall]);
  const groups = React.useMemo(() => together(seats, count, (row) => zones.findIndex((zone) => zone.rows.includes(hall[row].name))), [seats, count, zones, hall]);
  const open = groups.filter((group) => only < 0 || group.zone === only);
  const shown = aim ?? picked;
  const middle = { x: 0, row: Math.round(hall.length * 0.45) };
  const zone = shown && zones[shown.zone];
  const inside = (group: Group | null, seat: Seat) => Boolean(group && group.row === seat.row && group.seats.some((one) => one.no === seat.no));

  /** The group that is closest to a finger. It does not have to hit a seat. */
  const nearest = (x: number, y: number) => {
    let [best, least]: [Group | null, number] = [null, 34];
    for (const group of open) {
      const far = Math.min(...group.seats.map((seat) => Math.hypot(seat.x - x, seat.y - y))) + Math.hypot(group.x - x, group.y - y) * 0.12;
      if (far < least) [best, least] = [group, far];
    }
    return best;
  };
  const point = (event: React.PointerEvent) => {
    const box = map.current!.getBoundingClientRect();
    return nearest(((event.clientX - box.left) / box.width - 0.5) * wide * 2, ((event.clientY - box.top) / box.height) * (deep + 46) - 46);
  };
  /** Close to the middle, and not too near the stage and not too far. */
  const best = () => {
    const score = (group: Group) => Math.abs(group.x) / wide + Math.abs(group.row - hall.length * 0.4) / hall.length;
    return open.reduce<Group | null>((top, group) => (!top || score(group) < score(top) ? group : top), null);
  };
  /** What is read out when nobody has pointed at anything yet. */
  const told = shown ?? best();
  const change = (next: number) => {
    setOwn(next);
    // The new group stays where the old one was, if there is room.
    const line = picked && together(seats, next, () => picked.zone).filter((group) => group.row === picked.row);
    setPicked((line?.length && line.reduce((top, group) => (Math.abs(group.x - picked!.x) < Math.abs(top.x - picked!.x) ? group : top))) || null);
    setAim(null);
  };
  const keys = (event: React.KeyboardEvent) => {
    const now = aim ?? picked ?? best();
    if (!now) return;
    const line = (row: number) => open.filter((group) => group.row === row);
    let next: Group | undefined;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") next = line(now.row).at(Math.max(0, Math.min(line(now.row).length - 1, line(now.row).findIndex((group) => group.id === now.id) + (event.key === "ArrowRight" ? 1 : -1))));
    else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const way = event.key === "ArrowDown" ? 1 : -1;
      for (let row = now.row + way; row >= 0 && row < hall.length && !next; row += way) next = line(row).toSorted((a, b) => Math.abs(a.x - now.x) - Math.abs(b.x - now.x))[0];
    } else if (event.key === "Home" || event.key === "End") next = line(now.row).at(event.key === "Home" ? 0 : -1);
    else if (event.key === "Enter" || event.key === " ") setPicked(now);
    else return;
    event.preventDefault();
    setAim(next ?? now);
  };
  const chip = "grid h-10 min-w-10 place-items-center rounded-full border px-3 text-sm font-medium outline-none transition-colors hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";

  return (
    <div className={cn("@container w-full", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 @2xl:grid-cols-[minmax(0,1fr)_16rem] @4xl:grid-cols-[minmax(0,1fr)_19rem] @4xl:gap-8">
        <div className="grid content-start gap-5 @max-2xl:order-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div role="group" aria-label="How many people" className="flex items-center gap-1.5">
              {Array.from({ length: most }, (_, i) => (
                <button key={i} type="button" aria-pressed={count === i + 1} aria-label={`${i + 1} ${i ? "people" : "person"}`} onClick={() => change(i + 1)} className={cn(chip, "px-0")}>
                  {i + 1}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => (setPicked(best()), setAim(null))} className="h-10 rounded-full bg-secondary px-4 text-sm font-medium text-secondary-foreground outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-3 focus-visible:ring-ring/50">
              Best ones left
            </button>
          </div>
          <svg
            ref={map}
            viewBox={`${-wide} -46 ${wide * 2} ${deep + 46}`}
            role="listbox"
            aria-label={`${count === 1 ? "A free seat" : `${count} free seats together`}. Arrow keys move, Enter chooses.`}
            aria-activedescendant={`${id}${told?.id}`}
            tabIndex={0}
            onKeyDown={keys}
            onFocus={(event) => !shown && event.currentTarget.matches(":focus-visible") && setAim(told)}
            onBlur={() => setAim(null)}
            onPointerMove={(event) => {
              const next = point(event);
              if (next?.id !== aim?.id) setAim(next);
            }}
            onPointerLeave={() => setAim(null)}
            onPointerCancel={() => setAim(null)}
            onClick={(event) => {
              const next = point(event as unknown as React.PointerEvent);
              if (next) setPicked(next);
            }}
            className="w-full cursor-pointer touch-pan-y rounded-2xl outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <path d={`M${-wide * 0.62} -26Q0 ${-26 + wide * 0.16} ${wide * 0.62} -26`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <text y={-34} textAnchor="middle" className="fill-muted-foreground text-[10px] font-medium @xl:text-[7px] @3xl:text-[6px]">
              Stage
            </text>
            {seats.map((line, row) => {
              const mine = zones.findIndex((zone) => zone.rows.includes(hall[row].name));
              return (
                <g key={hall[row].name}>
                  {signs[row].map((spot, i) => (
                    <text key={i} aria-hidden x={spot.x.toFixed(2)} y={spot.y.toFixed(2)} textAnchor="middle" dominantBaseline="central" className={cn("text-[9px] font-medium @xl:text-[7px] @3xl:text-[5.4px]", shown?.row === row ? "fill-foreground" : "fill-muted-foreground")}>
                      {hall[row].name}
                    </text>
                  ))}
                  {line.map((seat) => {
                    if (!seat) return null;
                    const [lit, kept] = [inside(aim, seat), inside(picked, seat)];
                    const out = !seat.free || (only >= 0 && only !== mine);
                    return (
                      <rect
                        key={seat.no}
                        x={-4}
                        y={-4}
                        width={8}
                        height={8}
                        rx={2.6}
                        className={cn("transition-[fill,scale,opacity] duration-150 motion-reduce:transition-none", kept || lit ? "fill-foreground" : seat.free ? "fill-(--zone)" : "fill-muted-foreground/30", out && !kept && "scale-60", seat.free && out && "opacity-25", lit && "scale-118")}
                        style={{ "--zone": zones[mine]?.color ?? colors[mine] ?? colors[0], transformBox: "fill-box", transformOrigin: "center", translate: `${seat.x.toFixed(2)}px ${seat.y.toFixed(2)}px`, rotate: `${seat.turn.toFixed(2)}deg` } as React.CSSProperties}
                      />
                    );
                  })}
                </g>
              );
            })}
            {/* Only the group you are at is read out. A list of hundreds would help nobody. */}
            <g key={told?.id} id={`${id}${told?.id}`} role="option" aria-selected={Boolean(told && told.id === picked?.id)} aria-disabled={!told || undefined} aria-label={told ? `Row ${hall[told.row].name}, ${list(told.seats.map((seat) => seat.no))}, ${format(zones[told.zone].price * count)}` : `There are no ${count} free seats together`} />
          </svg>
          <div role="group" aria-label="Show one price only" className="flex flex-wrap gap-2">
            {zones.map((zone, i) => (
              <button key={zone.name} type="button" aria-pressed={only === i} onClick={() => (setOnly(only === i ? -1 : i), setAim(null))} className={cn(chip, "flex items-center gap-2 px-3.5")}>
                <span aria-hidden className="size-3 rounded-[4px]" style={{ background: zone.color ?? colors[i] ?? colors[0] }} />
                {zone.name}
                <span className="opacity-70">{format(zone.price)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="content-start @max-2xl:order-1 @max-2xl:contents @2xl:grid @2xl:gap-5">
          <div className="relative aspect-16/10 overflow-hidden rounded-3xl border @max-2xl:order-1">
            <Outlook from={shown ?? middle} rows={hall.length} scene={scene} />
            <p className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm">{shown ? `From row ${hall[shown.row].name}, ${Math.round(eyes(shown).back)} m away` : "From the middle"}</p>
          </div>
          <div className="@max-2xl:order-3">
            <div aria-live="polite" className="min-h-19">
              {shown && zone ? (
                <>
                  <p className="text-xl font-semibold tracking-tight">
                    Row {hall[shown.row].name}, {list(shown.seats.map((seat) => seat.no))}
                  </p>
                  <p className="mt-1 text-muted-foreground tabular-nums">
                    {zone.name}, {count > 1 && `${count} × `}
                    {format(zone.price)}
                  </p>
                </>
              ) : (
                <p className="max-w-xs text-pretty text-muted-foreground">Move over the map. You will see the stage from every seat before you choose one.</p>
              )}
            </div>
            <button
              type="button"
              disabled={!picked}
              onClick={() => picked && onChoose?.({ row: hall[picked.row].name, seats: picked.seats.map((seat) => seat.no), zone: zones[picked.zone].name, total: zones[picked.zone].price * count })}
              className="mt-3 flex h-12 w-full items-center justify-between rounded-full bg-primary px-6 font-medium text-primary-foreground outline-none transition-[scale,opacity] duration-150 active:scale-98 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-muted disabled:text-foreground/70 disabled:active:scale-100 motion-reduce:transition-none"
            >
              {picked ? action : "Pick a place first"}
              {picked && <span className="tabular-nums">{format(zones[picked.zone].price * count)}</span>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
