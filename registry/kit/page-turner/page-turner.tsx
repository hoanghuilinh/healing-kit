"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface PageTurnerProps extends Omit<React.ComponentProps<"section">, "children"> {
  /** The pages in order. The first one is the front cover, the last one the back. Sizes in `cqw` grow with the page. */
  pages: React.ReactNode[];
  /** Width of one page divided by its height. */
  ratio?: number;
  page?: number;
  /** The page it opens on, counted from 0. */
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Seconds it takes to turn a page. */
  pace?: number;
}

interface Point {
  x: number;
  y: number;
}
/** One sheet on its way. The spine is where x is 0, and the top of the page is where y is 0. */
interface Turn {
  /** The page to land on. */
  to: number;
  /** 1 lifts the right page, -1 the left one. */
  side: 1 | -1;
  front: number;
  back: number | null;
  under: number | null;
  wide: boolean;
  w: number;
  h: number;
  /** Which corner leads, the top one or the bottom one. */
  top: boolean;
  start: Point;
  goal: Point;
  /** Goes all the way by itself, shows its corner, or is in somebody's hand. */
  by: "itself" | "peek" | "hand";
}

/** How far the paper may stand out above or below the book, as a part of its height. */
const RISE = 0.06;

const near = (point: Point, from: Point, reach: number) => {
  const far = Math.hypot(point.x - from.x, point.y - from.y);
  return far > reach ? { x: from.x + ((point.x - from.x) * reach) / far, y: from.y + ((point.y - from.y) * reach) / far } : point;
};
/** Paper that leans too much would stand far out of the book. The farther a corner is from home, the less it may lean. */
function upright(dx: number, dy: number, h: number) {
  const far = Math.hypot(dx, dy);
  const free = Math.sqrt(8 * RISE) * h;
  const most = far > free ? (far - Math.sqrt(far * far - free * free)) / (4 * h) : free / (4 * h) + (1 - free / (4 * h)) * (1 - far / free);
  if (Math.abs(dy) <= most * far) return { x: dx, y: dy };
  return { x: Math.sign(dx || 1) * far * Math.sqrt(1 - most * most), y: Math.sign(dy) * far * most };
}
/** The part of a page on one side of the fold, as a clip path. `side` is above zero for what stays. It goes a pixel over the edge, because pages rarely end on a whole one. */
function cut(w: number, h: number, side: (x: number, y: number) => number) {
  const corners = [[-1, -1], [w + 1, -1], [w + 1, h + 1], [-1, h + 1]];
  const kept: string[] = [];
  corners.forEach(([x, y], i) => {
    const [nx, ny] = corners[(i + 1) % 4];
    const [a, b] = [side(x, y), side(nx, ny)];
    if (a >= 0) kept.push(`${x}px ${y}px`);
    if (a * b < 0) kept.push(`${(x + ((nx - x) * a) / (a - b)).toFixed(2)}px ${(y + ((ny - y) * a) / (a - b)).toFixed(2)}px`);
  });
  return `polygon(${kept.length ? kept : "0 0"})`;
}
/** Light and shade along the fold. Stops are [how far from the fold in page widths, gray, strength]. */
function shade(w: number, h: number, fold: Point, way: Point, stops: [number, number, number][]) {
  const from = (fold.x - w / 2) * way.x + (fold.y - h / 2) * way.y + (Math.abs(w * way.x) + Math.abs(h * way.y)) / 2;
  return `linear-gradient(${Math.atan2(way.x, -way.y)}rad, transparent ${from}px, ${stops.map(([at, gray, strength]) => `rgb(${gray} ${gray} ${gray} / ${strength.toFixed(3)}) ${from + at * w}px`)})`;
}

const CSS = `@keyframes page-turner-in { from { opacity: 0 } }`;

/** A book with pages you can take by the corner. Everything on them stays real: text, links and buttons. */
export function PageTurner({ ref, pages, ratio = 0.72, page: given, defaultPage = 0, onPageChange, pace = 0.9, className, onKeyDown, ...props }: PageTurnerProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const book = React.useRef<HTMLDivElement>(null);
  const front = React.useRef<HTMLDivElement>(null);
  const back = React.useRef<HTMLDivElement>(null);
  const under = React.useRef<HTMLDivElement>(null);
  /** The three layers of the sheet that is in the air: what still lies flat, what is folded over, and the page below. */
  const layers = React.useRef<{ sheet: HTMLElement; flap: HTMLElement; below: HTMLElement | null } | null>(null);

  const last = pages.length - 1;
  const [own, setOwn] = React.useState(defaultPage);
  /** Where it should be open, and where it is open right now. */
  const wanted = Math.max(0, Math.min(last, given ?? own));
  const [open, setOpen] = React.useState(wanted);
  const [turn, setTurn] = React.useState<Turn | null>(null);
  /** The sheet was let go and is on its way over. */
  const [sure, setSure] = React.useState(false);
  const corner = React.useRef<Point>({ x: 0, y: 0 });
  const frame = React.useRef(0);
  const hand = React.useRef<{ id: number; x: number; y: number; from: Point; moved: boolean; speed: number; at: number } | null>(null);

  const ask = (to: number) => {
    const next = Math.max(0, Math.min(last, to));
    if (next === wanted) return;
    setOwn(next);
    onPageChange?.(next);
  };
  const isWide = () => {
    const box = book.current;
    return !!box && box.clientWidth > box.clientHeight * ratio * 1.5;
  };
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spread = (page: number) => Math.ceil(page / 2);
  /** The page that a turn to the left or right leads to. */
  const beside = (from: number, by: number, wide = isWide()) => {
    const to = wide ? Math.max(0, (spread(from) + by) * 2 - 1) : from + by;
    return to < 0 || to > last || (wide && spread(from) + by < 0) ? null : to;
  };

  const lift = (to: number, top: boolean, by: Turn["by"]) => {
    const wide = isWide();
    const box = book.current;
    if (!box) return;
    const [w, h] = [wide ? box.clientWidth / 2 : box.clientWidth, box.clientHeight];
    const forth = to > open;
    const y = top ? 0 : h;
    const [right, left] = [{ x: w, y }, { x: -w, y }];
    const [now, next] = [spread(open), spread(to)];
    const known = (n: number) => (n >= 0 && n <= last ? n : null);
    const plan = wide
      ? forth
        ? { side: 1 as const, front: now * 2, back: known(next * 2 - 1), under: known(next * 2), start: right, goal: left }
        : { side: -1 as const, front: now * 2 - 1, back: known(next * 2), under: known(next * 2 - 1), start: left, goal: right }
      : // One page at a time: the sheet goes out to the left, and comes back in from there.
        forth
        ? { side: 1 as const, front: open, back: null, under: to, start: right, goal: left }
        : { side: 1 as const, front: to, back: null, under: open, start: left, goal: right };
    corner.current = plan.start;
    setSure(by === "itself");
    setTurn({ to, wide, w, h, top, by, ...plan });
  };

  const paint = (turn: Turn, to: Point) => {
    if (!layers.current) return;
    corner.current = to;
    const { w, h, side, top } = turn;
    const home = { x: side * w, y: top ? 0 : h };
    // Paper does not stretch, so the corner stays within reach of both ends of the spine.
    const at = near(near(to, { x: 0, y: h - home.y }, Math.hypot(w, h)), { x: 0, y: home.y }, w);
    const { x: dx, y: dy } = upright(at.x - home.x, at.y - home.y, h);
    const far = Math.hypot(dx, dy);
    const { sheet, flap, below } = layers.current;
    flap.hidden = far < 0.5;
    if (flap.hidden) {
      sheet.style.clipPath = "";
      return;
    }
    const n = { x: dx / far, y: dy / far };
    const mid = { x: home.x + dx / 2, y: home.y + dy / 2 };
    // Above zero is the part that still lies flat. The rest is folded over along the line where this is zero.
    const flat = (x: number, y: number) => (x - mid.x) * n.x + (y - mid.y) * n.y;
    const left = side > 0 ? 0 : -w;
    const edge = side > 0 ? w : 0;
    sheet.style.clipPath = cut(w, h, (x, y) => flat(x + left, y));
    // Folding is a reflection. The back of the sheet is a reflection too, and two of them make a turn.
    const turned = 2 * n.x * n.x - 1;
    const lean = 2 * n.x * n.y;
    const off = 2 * flat(edge, 0);
    flap.style.transform = `matrix(${turned},${lean},${-lean},${turned},${edge - off * n.x},${-off * n.y})`;
    const page = flap.firstElementChild as HTMLElement;
    page.style.clipPath = cut(w, h, (x, y) => -flat(edge - x, y));

    // Both ends of the way are flat, and flat paper has no shade.
    const [rise, rest] = [Math.min(1, far / (w * 0.5)), Math.min(1, Math.hypot(2 * home.x + dx, dy) / (w * 0.5))];
    const strength = rise * rest;
    (page.lastElementChild as HTMLElement).style.background = shade(w, h, { x: edge - mid.x, y: mid.y }, { x: n.x, y: -n.y }, [
      [0, 0, 0.3 * strength],
      [0.035, 0, 0.05 * strength],
      [0.09, 255, 0.3 * strength],
      [0.22, 0, 0.09 * strength],
      [0.6, 0, 0],
    ]);
    const floor = below?.lastElementChild as HTMLElement | null;
    if (floor)
      floor.style.background = shade(w, h, { x: mid.x - left, y: mid.y }, { x: -n.x, y: -n.y }, [
        [0, 0, 0.42 * rise],
        [0.05, 0, 0.18 * rise],
        [0.3, 0, 0],
      ]);
  };

  /** Moves the corner somewhere by itself. It takes a small arc, as a hand would. */
  const run = (turn: Turn, to: Point, seconds: number, ease: (t: number) => number, then?: () => void) => {
    cancelAnimationFrame(frame.current);
    const from = corner.current;
    const arc = (Math.abs(to.x - from.x) / (2 * turn.w)) * turn.h * 0.13 * (turn.top ? 1 : -1);
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const t = Math.min(1, (now - began) / (seconds * 1000));
      const e = ease(t);
      paint(turn, { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e + Math.sin(Math.PI * e) * arc });
      if (t < 1) frame.current = requestAnimationFrame(step);
      else then?.();
    };
    frame.current = requestAnimationFrame(step);
  };
  const smooth = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const settle = (t: number) => 1 - (1 - t) ** 3;
  const glide = (turn: Turn, over: boolean, hurried = false) => {
    const to = over ? turn.goal : turn.start;
    const way = Math.abs(to.x - corner.current.x) / (2 * turn.w);
    run(turn, to, Math.max(0.18, pace * (hurried ? Math.sqrt(way) * 0.8 : way || 1)), hurried ? settle : smooth, () => {
      setTurn(null);
      setSure(false);
      if (over) setOpen(turn.to);
    });
  };
  const land = (turn: Turn, over: boolean) => {
    setSure(over);
    glide(turn, over, true);
  };
  /** The corner next to the pointer comes up a little, to say that it can be taken. */
  const peek = (turn: Turn) => run(turn, { x: turn.start.x * 0.8, y: turn.start.y + (turn.top ? 1 : -1) * turn.h * 0.07 }, 0.35, settle);

  // The sheet has just been lifted. It is drawn before the browser shows it, and wiped clean when it lies down again.
  const begin = React.useEffectEvent((turn: Turn) => {
    paint(turn, corner.current);
    if (turn.by === "itself") glide(turn, true);
    if (turn.by === "peek") peek(turn);
  });
  React.useLayoutEffect(() => {
    if (!turn) return;
    const [sheet, flap] = [front.current, back.current];
    if (!sheet || !flap) return;
    layers.current = { sheet, flap, below: under.current };
    begin(turn);
    return () => {
      cancelAnimationFrame(frame.current);
      layers.current = null;
      sheet.style.clipPath = "";
    };
  }, [turn]);

  // Follows the page it is asked for, one turn after the other.
  const follow = React.useEffectEvent(() => {
    if (turn || wanted === open) return;
    if (calm() || (isWide() && spread(wanted) === spread(open))) setOpen(wanted);
    else lift(wanted, false, "itself");
  });
  React.useEffect(() => {
    const next = requestAnimationFrame(() => follow());
    return () => cancelAnimationFrame(next);
  }, [wanted, open, turn]);
  // A sheet that was lifted for another size of the book is put down.
  React.useEffect(() => {
    const watch = new ResizeObserver(() => setTurn((was) => (was && was.h !== book.current?.clientHeight ? null : was)));
    watch.observe(book.current!);
    return () => watch.disconnect();
  }, []);

  /** Takes a sheet by its outer edge. */
  const take = (event: React.PointerEvent, by: 1 | -1, moved: boolean) => {
    const box = book.current!.getBoundingClientRect();
    if (turn?.by === "itself" || sure) return false;
    if (!turn) {
      const to = beside(open, by);
      if (to === null) return false;
      lift(to, event.clientY < box.top + box.height / 2, "hand");
    }
    cancelAnimationFrame(frame.current);
    hand.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: corner.current, moved, speed: 0, at: event.timeStamp };
    return true;
  };
  const drag = (event: React.PointerEvent) => {
    const held = hand.current;
    if (!held || held.id !== event.pointerId || !turn) return;
    const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
    if (Math.abs(dx) > 3) held.moved = true;
    const last = corner.current.x;
    // With one page there is only half the room for the same way.
    paint(turn, { x: held.from.x + dx * (turn.wide ? 1 : 2), y: held.from.y + dy });
    const passed = Math.max(1, event.timeStamp - held.at);
    held.speed = held.speed * 0.6 + ((corner.current.x - last) / passed) * 0.4;
    held.at = event.timeStamp;
  };
  const drop = (event: React.PointerEvent) => {
    const held = hand.current;
    if (!held || held.id !== event.pointerId) return;
    hand.current = null;
    if (!turn) return;
    const way = Math.sign(turn.goal.x - turn.start.x);
    const flung = Math.abs(held.speed) > 0.35 ? held.speed : corner.current.x;
    const over = event.type !== "pointercancel" && (!held.moved || flung * way > 0);
    if (over) ask(turn.to);
    setSure(over);
    glide(turn, over, held.moved);
  };

  // A finger may start anywhere on the page. Sideways turns it, up and down scrolls as usual.
  const swipe = React.useRef<{ id: number; x: number; y: number } | null>(null);

  const now = spread(open);
  const at = spread(sure && turn ? turn.to : open);
  const ends = Math.ceil((last + 1) / 2);
  const shown = [...new Set([now * 2 - 1, now * 2, turn?.under, turn?.front].filter((n): n is number => n != null && n >= 0 && n <= last))].sort((a, b) => a - b);
  const [hasLeft, hasRight] = [now * 2 - 1 >= 0, now * 2 <= last];
  const names = hasLeft && hasRight ? `Pages ${now * 2} and ${now * 2 + 1} of ${last + 1}` : `Page ${open + 1} of ${last + 1}`;
  const [before, after] = [wanted > 0, wanted < last && !(spread(wanted) === ends)];
  const button = "grid size-11 place-items-center rounded-full outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/60 aria-disabled:pointer-events-none aria-disabled:opacity-35";

  const paper = "overflow-hidden bg-card text-card-foreground [container-type:size]";
  /** The hollow next to the spine, on every page that lies flat. */
  const hollow = (left: boolean) => (
    <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 w-[14%] from-black/20 via-black/5 to-transparent", left ? "right-0 bg-linear-to-l @max-2xl/book:hidden" : "left-0 bg-linear-to-r")} />
  );

  return (
    <section
      ref={root}
      aria-roledescription="book"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || (event.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
        const to = { ArrowRight: beside(wanted, 1), ArrowLeft: beside(wanted, -1), PageDown: beside(wanted, 1), PageUp: beside(wanted, -1), Home: 0, End: last }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        if (to !== null) ask(to);
      }}
      className={cn("@container/book w-full overflow-clip", className)}
      {...props}
    >
      <style href="page-turner" precedence="component">
        {CSS}
      </style>
      <div
        ref={book}
        className="relative mx-auto aspect-(--page) touch-pan-y @2xl/book:my-[calc(var(--rise)*50cqw/var(--page)+0.75rem)] @2xl/book:w-[calc(100%-4rem)] motion-safe:transition-[translate] motion-safe:duration-700 motion-safe:ease-[cubic-bezier(.4,0,.2,1)] @2xl/book:[aspect-ratio:calc(var(--page)*2)] @2xl/book:translate-x-(--shift) @max-2xl/book:overflow-hidden @max-2xl/book:rounded-sm"
        style={{ "--page": ratio, "--rise": RISE, "--shift": at === 0 ? "-25%" : at === ends && last % 2 ? "25%" : "0%" } as React.CSSProperties}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" && event.isPrimary && !calm()) swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          const from = swipe.current;
          if (from?.id === event.pointerId && !hand.current) {
            const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
            if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
            swipe.current = null;
            if (take(event, dx < 0 ? 1 : -1, true)) event.currentTarget.setPointerCapture(event.pointerId);
          } else drag(event);
        }}
        onPointerUp={(event) => {
          swipe.current = null;
          drop(event);
        }}
        onPointerCancel={(event) => {
          swipe.current = null;
          drop(event);
        }}
      >
        <span aria-hidden className={cn("absolute inset-y-0 rounded-sm shadow-[0_1.5rem_2.5rem_-1.25rem_rgb(0_0_0/.4)] @max-2xl/book:hidden", hasLeft ? "left-0" : "left-1/2", hasRight ? "right-0" : "right-1/2")} />
        {/* What is left of the book on either side. */}
        {[hasLeft ? now - 1 : 0, hasRight ? ends - now - 1 : 0].map((sheets, i) => (
          <span
            key={i}
            aria-hidden
            className={cn("absolute inset-y-[0.4%] bg-[repeating-linear-gradient(90deg,var(--color-border)_0_1px,var(--color-card)_1px_2px)] @max-2xl/book:hidden motion-safe:transition-[width] motion-safe:duration-500", i ? "left-full rounded-r-xs" : "right-full rounded-l-xs")}
            style={{ width: Math.min(6, sheets) * 2 }}
          />
        ))}
        {shown.map((n) => {
          const left = n % 2 === 1;
          const role = turn?.front === n ? "front" : turn?.under === n ? "under" : "flat";
          // With one page, only the open one is there. The other half waits for more room.
          const beyond = turn ? !turn.wide && role === "flat" : n !== open;
          return (
            <div
              key={n}
              ref={role === "front" ? front : role === "under" ? under : undefined}
              inert={role === "under" || undefined}
              data-page={n}
              className={cn(
                "absolute inset-y-0 w-full @2xl/book:w-1/2",
                paper,
                left ? "left-0 rounded-l-sm" : "left-0 rounded-r-sm @2xl/book:left-1/2",
                role === "under" ? "z-0" : "z-1",
                beyond && "@max-2xl/book:hidden",
                "motion-reduce:animate-[page-turner-in_.25s]",
              )}
            >
              {pages[n]}
              {hollow(left)}
              <span aria-hidden className={cn("pointer-events-none absolute inset-0", role !== "under" && "hidden")} />
            </div>
          );
        })}
        {turn && turn.under === null && turn.wide && <span ref={under} hidden />}
        {turn && (
          <div ref={back} inert aria-hidden className={cn("pointer-events-none absolute top-0 left-0 z-2 h-full w-full origin-top-left drop-shadow-[0_0_10px_rgb(0_0_0/.28)] @2xl/book:w-1/2", turn.wide && "left-1/2")}>
            <div className={cn("absolute inset-0", paper)}>
              {turn.back !== null ? (
                <>
                  {pages[turn.back]}
                  {hollow(turn.side > 0)}
                </>
              ) : (
                // Nothing is printed on the back, so the front shows through.
                <>
                  <div className="absolute inset-0 -scale-x-100 overflow-hidden [container-type:size]">{pages[turn.front]}</div>
                  <span className="absolute inset-0 bg-white/85" />
                </>
              )}
              <span className="absolute inset-0" />
            </div>
          </div>
        )}
        {([-1, 1] as const).map((by) => {
          const there = by < 0 ? before : after;
          return (
            there && (
              <span
                key={by}
                aria-hidden
                data-edge={by}
                className={cn("absolute inset-y-0 z-3 w-[7%] min-w-8 cursor-grab touch-pan-y active:cursor-grabbing motion-reduce:cursor-pointer", by < 0 ? "left-0 @max-2xl/book:hidden" : "right-0")}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "mouse" || event.buttons || calm()) return;
                  const box = book.current!.getBoundingClientRect();
                  const to = beside(open, by);
                  // It may still be on its way down from the last time.
                  if (turn) return turn.to === to && turn.by !== "itself" && !sure && !hand.current ? peek(turn) : undefined;
                  if (to !== null) lift(to, event.clientY < box.top + box.height / 2, "peek");
                }}
                onPointerLeave={() => {
                  if (!hand.current && turn && turn.by !== "itself" && !sure) land(turn, false);
                }}
                onPointerDown={(event) => {
                  if (event.button || event.pointerType !== "mouse" || calm()) return;
                  event.preventDefault();
                  if (take(event, by, false)) event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onClick={(event) => {
                  // A tap, or a click with motion turned off. A mouse has already done it by now.
                  const to = beside(wanted, by);
                  if ((calm() || (event.nativeEvent as PointerEvent).pointerType !== "mouse") && to !== null) ask(to);
                }}
              />
            )
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-center gap-2 text-sm">
        <button type="button" aria-label="Page before" aria-disabled={!before} onClick={() => before && ask(beside(wanted, -1) ?? 0)} className={button}>
          <ChevronLeftIcon className="size-4.5" />
        </button>
        <p role="status" className="min-w-36 text-center text-muted-foreground tabular-nums">
          <span className="@2xl/book:hidden">
            Page {open + 1} of {last + 1}
          </span>
          <span className="@max-2xl/book:hidden">{names}</span>
        </p>
        <button type="button" aria-label="Page after" aria-disabled={!after} onClick={() => after && ask(beside(wanted, 1) ?? last)} className={button}>
          <ChevronRightIcon className="size-4.5" />
        </button>
      </div>
    </section>
  );
}
