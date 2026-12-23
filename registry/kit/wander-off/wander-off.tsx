"use client";

import * as React from "react";
import { ArrowUpIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface WanderOffPicture {
  src: string;
  alt: string;
  width: number;
  height: number;
  title?: string;
  note?: string;
}

export interface WanderOffProps extends React.ComponentProps<"div"> {
  pictures: WanderOffPicture[];
  /** What stands where everyone starts, such as a title. It stays there when they wander off. */
  children?: React.ReactNode;
  /** Name of the whole thing, for screen readers. */
  label?: string;
  /** Width of the nearest pictures. In a narrow frame they are smaller. */
  size?: number;
  /** How much further away the furthest ones are. 0 hangs all of them on one wall. */
  depth?: number;
  /** Space between pictures. */
  room?: number;
  /** Pixels per second it moves by itself once it is let go. */
  drift?: number;
  back?: string;
}

/** Three walls behind each other: how deep each one is, how loosely it is hung, where its rows start, and how much haze lies in front of it. */
const WALLS = [
  { deep: 0, loose: 1.85, row: 0.5, haze: 0 },
  { deep: 0.58, loose: 2, row: 0.1, haze: 0.34 },
  { deep: 1, loose: 2.1, row: 0.7, haze: 0.64 },
];

interface Spot {
  picture: number;
  /** The same picture again, further along. */
  copy: boolean;
  wall: number;
  near: number;
  x: number;
  y: number;
  width: number;
  height: number;
}
interface Plan {
  pictures: WanderOffPicture[];
  spots: Spot[];
  /** Each wall repeats after this many pixels, always further than anyone can see at once. */
  walls: { width: number; height: number }[];
  width: number;
  height: number;
}

const wrap = (value: number, length: number) => value - Math.floor(value / length) * length;
const chance = (seed: number) => wrap(Math.sin(seed * 127.1 + 11.7) * 43758.5453, 1);

function hang(pictures: WanderOffPicture[], width: number, height: number, clear: { width: number; height: number }, wanted: number, depth: number, room: number): Plan {
  const size = Math.min(wanted, width * 0.42);
  const spots: Spot[] = [];
  const walls: Plan["walls"] = [];
  for (const [wall, { deep, loose, row: first }] of WALLS.entries()) {
    const near = 1 - deep * depth;
    // What is further away also hangs closer together.
    const cell = size * loose * room * near ** 0.6;
    const cols = Math.max(2, Math.ceil((width + size * near * 1.7) / cell));
    let rows = Math.ceil((height + size * near * 1.7) / cell);
    rows += rows % 2;
    // Everything has to hang somewhere, however small the frame is.
    if (!wall) while (cols * rows < pictures.length + 3) rows += 2;
    walls.push({ width: cols * cell, height: rows * cell });
    for (let i = 0; i < cols * rows; i++) {
      const [col, row] = [i % cols, Math.floor(i / cols)];
      const seed = i + wall * 97;
      spots.push({ picture: -1, copy: true, wall, near, x: wrap(col + (row % 2) / 2 + (chance(seed) - 0.5) * 0.3 + wall * 0.31, cols) * cell, y: wrap(row + first + (chance(seed + 0.5) - 0.5) * 0.24, rows) * cell, width: size, height: size });
    }
  }
  /** Where it is from the middle of the frame, before anyone moves. */
  const from = (spot: Spot) => [spot.x - walls[spot.wall].width / 2, spot.y - walls[spot.wall].height / 2];
  const far = (a: Spot, b: Spot) => {
    const [[ax, ay], [bx, by]] = [from(a), from(b)];
    return Math.hypot(ax - bx, ay - by);
  };
  const free = spots.filter((spot) => {
    const [x, y] = from(spot);
    return !clear.width || Math.abs(x) > (clear.width + size * spot.near) / 2 + 20 || Math.abs(y) > (clear.height + size * spot.near) / 2 + 20;
  });
  free.sort((a, b) => a.wall - b.wall || Math.hypot(...from(a)) - Math.hypot(...from(b)));
  for (const [i, spot] of free.entries()) {
    let best = i;
    if (i >= pictures.length) {
      // The same picture twice is fine, as long as nobody sees both.
      let most = -1;
      for (const [k] of pictures.entries()) {
        const next = Math.min(...free.slice(0, i).map((one) => (one.picture === k ? far(one, spot) : Infinity)));
        if (next > most) [most, best] = [next, k];
      }
    } else spot.copy = false;
    const { width: w, height: h } = pictures[best];
    spot.picture = best;
    // About the same area each, whatever shape they have.
    spot.width = size * Math.sqrt(w / h);
    spot.height = size * Math.sqrt(h / w);
  }
  return { pictures, spots: free, walls, width, height };
}

/** Pictures in every direction, without an edge. Drag to walk, let go to drift, press one to look at it. */
export function WanderOff({ ref, pictures, children, label = "Pictures", size = 270, depth = 0.55, room = 1, drift = 12, back = "Back to the start", className, ...props }: WanderOffProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [plan, setPlan] = React.useState<Plan | null>(null);
  /** The spot someone is looking at, or -1. */
  const [open, setOpen] = React.useState(-1);
  const [over, setOver] = React.useState(-1);
  // It arrives from the side, and comes to rest at the start.
  const walk = React.useRef({ x: 260, y: 130, vx: -1e-4, vy: 0, goal: { x: 0, y: 0 } as { x: number; y: number } | null, thrown: false, held: false, look: [0, 0], leaning: [0, 0], lift: [] as [number, number][] });
  const hand = React.useRef<{ id: number; x: number; y: number; moved: boolean; trail: [number, number, number][] }>(null);
  const swallow = React.useRef(false);
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The same pictures in a new array are still the same pictures.
  const which = pictures.map((one) => `${one.src} ${one.width} ${one.height}`).join();

  const frame = React.useEffectEvent((node: HTMLElement, time: number) => {
    if (!plan) return;
    const now = walk.current;
    const still = calm();
    if (now.goal) {
      const part = still ? 1 : 1 - Math.exp(-time / 170);
      now.x += (now.goal.x - now.x) * part;
      now.y += (now.goal.y - now.y) * part;
      if (Math.hypot(now.goal.x - now.x, now.goal.y - now.y) < 0.5) now.goal = null;
    } else if (!now.held && open < 0) {
      const speed = Math.hypot(now.vx, now.vy);
      // Slows down to a stroll, and keeps the direction it was thrown in. It waits while someone is pointing at a picture.
      const stroll = still || over >= 0 || node.contains(document.activeElement) ? 0 : drift / 1000;
      const next = still ? 0 : stroll + (speed - stroll) * Math.exp(-time / 480);
      // Until someone throws it, it only walks in a small circle, so the start stays in sight.
      const way = Math.atan2(now.vy, now.vx) + (now.thrown ? 0 : (next * time) / 56);
      [now.vx, now.vy] = [Math.cos(way) * Math.max(next, 1e-4), Math.sin(way) * Math.max(next, 1e-4)];
      if (next > 1e-3) [now.x, now.y] = [now.x + now.vx * time, now.y + now.vy * time];
    }
    for (const i of [0, 1]) now.leaning[i] += ((still ? 0 : now.look[i]) - now.leaning[i]) * (1 - Math.exp(-time / 220));

    const [x, y] = [now.x + now.leaning[0], now.y + now.leaning[1]];
    const { width, height, walls } = plan;
    const sign = node.querySelector<HTMLElement>("[data-sign]")!;
    for (const one of node.querySelectorAll<HTMLElement>("[data-spot]")) {
      const i = Number(one.dataset.spot);
      const spot = plan.spots[i];
      const wall = walls[spot.wall];
      const lift = (now.lift[i] ??= [0, 0]);
      const step = still ? 1 : 1 - Math.exp(-time / 85);
      lift[0] += ((open === i ? 1 : 0) - lift[0]) * step;
      lift[1] += (lift[0] - lift[1]) * step;
      const t = lift[1] < 0.001 ? 0 : lift[1];
      const large = Math.min((width - 40) / spot.width, (height - 168) / spot.height);
      const left = wrap(spot.x + x * spot.near, wall.width) - (wall.width - width) / 2;
      const top = wrap(spot.y + y * spot.near, wall.height) - (wall.height - height) / 2;
      const scale = spot.near + (large - spot.near) * t;
      one.style.transform = `translate3d(${(left + (width / 2 - left) * t - spot.width / 2).toFixed(2)}px, ${(top + (height / 2 - 24 - top) * t - spot.height / 2).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      one.style.zIndex = t ? "8" : String(3 - spot.wall);
      one.style.outlineWidth = `${(3 / scale).toFixed(2)}px`;
      if (i !== (open < 0 ? over : open)) continue;
      // The sign hangs under the picture, and stays on the wall we can see.
      const half = sign.offsetWidth / 2 + 12;
      const across = Math.max(half, Math.min(width - half, left + (width / 2 - left) * t));
      const under = Math.min(height - sign.offsetHeight - 12, top + (height / 2 - 24 - top) * t + (spot.height * scale) / 2 + 12);
      sign.style.transform = `translate3d(${across.toFixed(2)}px, ${under.toFixed(2)}px, 0) translateX(-50%)`;
    }
    const start = node.querySelector<HTMLElement>("[data-start]")!;
    start.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    const home = node.querySelector<HTMLElement>("[data-home]")!;
    const away = open < 0 && Math.hypot(now.x, now.y) > Math.min(width, height) * 0.75;
    home.toggleAttribute("data-away", away);
    home.inert = !away;
    home.style.setProperty("--way", `${Math.atan2(now.x, -now.y).toFixed(3)}rad`);
    node.dataset.ready = "";
  });

  React.useEffect(() => {
    const node = root.current!;
    let [run, before, seen] = [0, 0, false];
    const loop = (time: number) => {
      frame(node, Math.min(50, time - before));
      before = time;
      run = requestAnimationFrame(loop);
    };
    const eye = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === seen) return;
      seen = entry.isIntersecting;
      cancelAnimationFrame(run);
      before = performance.now();
      if (seen) run = requestAnimationFrame(loop);
    });
    eye.observe(node);
    return () => {
      eye.disconnect();
      cancelAnimationFrame(run);
    };
  }, []);

  /** Whether the page itself has somewhere to go. Then a finger that starts up or down, and the wheel, belong to the page. */
  const scrolls = () => document.documentElement.scrollHeight > window.innerHeight + 2;
  const arrange = React.useEffectEvent((node: HTMLElement) => {
    const start = node.querySelector<HTMLElement>("[data-start]")!;
    node.style.touchAction = scrolls() ? "pan-y" : "none";
    if (!node.clientWidth || !node.clientHeight) return;
    walk.current.lift = [];
    setOpen(-1);
    setPlan(hang(pictures, node.clientWidth, node.clientHeight, { width: start.offsetWidth, height: start.offsetHeight }, size, depth, room));
  });
  const roll = React.useEffectEvent((event: WheelEvent) => {
    if (event.ctrlKey || (scrolls() && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return;
    event.preventDefault();
    const now = walk.current;
    const unit = event.deltaMode ? 30 : 1;
    now.goal = null;
    setOpen(-1);
    [now.x, now.y] = [now.x - event.deltaX * unit, now.y - event.deltaY * unit];
  });
  React.useEffect(() => {
    const node = root.current!;
    const watch = new ResizeObserver(() => arrange(node));
    watch.observe(node);
    const wheel = (event: WheelEvent) => roll(event);
    node.addEventListener("wheel", wheel, { passive: false });
    return () => {
      watch.disconnect();
      node.removeEventListener("wheel", wheel);
    };
  }, [which, size, depth, room]);

  /** Brings a spot to the middle. */
  const toward = (i: number) => {
    const { spots, walls, width, height } = plan!;
    const [spot, now] = [spots[i], walk.current];
    const wall = walls[spot.wall];
    const left = wrap(spot.x + now.x * spot.near, wall.width) - (wall.width - width) / 2;
    const top = wrap(spot.y + now.y * spot.near, wall.height) - (wall.height - height) / 2;
    now.goal = { x: now.x + (width / 2 - left) / spot.near, y: now.y + (height / 2 - top) / spot.near };
  };
  const drop = (event: React.PointerEvent) => {
    const it = hand.current;
    if (it?.id !== event.pointerId) return;
    hand.current = null;
    const now = walk.current;
    now.held = false;
    if (!it.moved) return;
    swallow.current = true;
    setTimeout(() => (swallow.current = false), 0);
    // A hand that stops before it lets go is not throwing.
    const fresh = it.trail.filter(([, , at]) => event.timeStamp - at < 90);
    const [first, last] = [fresh[0], fresh.at(-1)];
    if (!first || !last || last[2] - first[2] < 8) return;
    [now.vx, now.vy] = [(last[0] - first[0]) / (last[2] - first[2]), (last[1] - first[1]) / (last[2] - first[2])];
    now.thrown = true;
  };

  const shown = open >= 0 ? plan?.spots[open] : undefined;
  const name = plan?.pictures[(shown ?? plan.spots[over])?.picture ?? -1];
  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={cn("group/plane relative h-svh cursor-grab touch-pan-y overflow-clip bg-background text-foreground select-none active:cursor-grabbing", className)}
      onPointerDown={(event) => {
        if (event.button || hand.current || (event.target as Element).closest("a, [data-home]")) return;
        hand.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, trail: [] };
      }}
      onPointerMove={(event) => {
        const [it, now] = [hand.current, walk.current];
        const box = event.currentTarget;
        if (event.pointerType === "mouse") now.look = [(0.5 - event.nativeEvent.clientX / window.innerWidth) * 36, (0.5 - event.nativeEvent.clientY / window.innerHeight) * 28];
        if (it?.id !== event.pointerId) return;
        const [dx, dy] = [event.clientX - it.x, event.clientY - it.y];
        if (!it.moved) {
          if (Math.hypot(dx, dy) < 5) return;
          it.moved = true;
          box.setPointerCapture(event.pointerId);
          now.goal = null;
          now.held = true;
          setOpen(-1);
          setOver(-1);
        }
        [it.x, it.y] = [event.clientX, event.clientY];
        [now.x, now.y] = [now.x + dx, now.y + dy];
        it.trail = [...it.trail.slice(-12), [event.clientX, event.clientY, event.timeStamp]];
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
      onDragStart={(event) => event.preventDefault()}
      onClick={(event) => {
        if (swallow.current) return;
        const spot = (event.target as Element).closest<HTMLElement>("[data-spot]");
        const next = Number(spot?.dataset.spot ?? -1);
        setOpen(next === open ? -1 : next);
        // Not every browser does this by itself, and the arrow keys need it.
        if (spot instanceof HTMLButtonElement) spot.focus({ preventScroll: true });
      }}
      onKeyDown={(event) => {
        const way = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
        if (event.key === "Escape" && open >= 0) setOpen(-1);
        else if (way && shown && way[0]) {
          const next = wrap(shown.picture - way[0], plan!.pictures.length);
          const spot = plan!.spots.findIndex((one) => one.picture === next && !one.copy);
          setOpen(spot);
          event.currentTarget.querySelector<HTMLElement>(`[data-spot="${spot}"]`)?.focus({ preventScroll: true });
        } else if (way && !shown) {
          const now = walk.current;
          const at = now.goal ?? now;
          now.goal = { x: at.x + way[0] * 180, y: at.y + way[1] * 180 };
        } else return;
        event.preventDefault();
      }}
      {...props}
    >
      {plan?.spots.map((spot, i) => {
        const picture = plan.pictures[spot.picture];
        const Tag = spot.copy ? "div" : "button";
        return (
          <Tag
            key={i}
            data-spot={i}
            {...(spot.copy ? { "aria-hidden": true } : { type: "button", "aria-label": [picture.title, picture.alt].filter(Boolean).join(": "), "aria-pressed": open === i })}
            onPointerEnter={(event: React.PointerEvent) => event.pointerType === "mouse" && !hand.current?.moved && setOver(i)}
            onPointerLeave={() => setOver((one) => (one === i ? -1 : one))}
            onFocus={(event: React.FocusEvent<HTMLElement>) => event.currentTarget.matches(":focus-visible") && open < 0 && toward(i)}
            className={cn(
              "absolute top-0 left-0 overflow-hidden rounded-[3px] opacity-0 outline-offset-4 transition-opacity duration-700 group-data-ready/plane:opacity-100 focus-visible:outline-3 focus-visible:outline-ring after:absolute after:inset-0 after:bg-background after:opacity-(--haze) after:transition-opacity after:duration-500 motion-reduce:transition-none motion-reduce:after:transition-none",
              spot.wall === 0 ? "shadow-[0_24px_48px_-20px_rgb(0_0_0/.45)]" : spot.wall === 1 && "shadow-[0_14px_30px_-14px_rgb(0_0_0/.35)]",
            )}
            style={{ width: spot.width, height: spot.height, "--haze": open === i || (open < 0 && over === i) ? 0 : open < 0 ? WALLS[spot.wall].haze : 0.86 } as React.CSSProperties}
          >
            <img src={picture.src} alt="" width={picture.width} height={picture.height} decoding="async" draggable={false} className="size-full object-cover" />
          </Tag>
        );
      })}
      <div data-start className={cn("absolute top-1/2 left-1/2 z-5 w-max max-w-[86%] -translate-1/2 transition-opacity duration-500 motion-reduce:transition-none", open >= 0 && "opacity-10")} onFocus={() => (walk.current.goal = { x: 0, y: 0 })}>
        {children}
      </div>

      <p data-sign aria-live="polite" className={cn("pointer-events-none absolute top-0 left-0 z-10 w-max max-w-4/5 rounded-lg bg-background/85 px-3 py-1.5 text-center text-sm backdrop-blur-md transition-opacity duration-300 motion-reduce:transition-none", !name?.title && "opacity-0")}>
        <span className="block font-medium">{name?.title}</span>
        <span className="block text-muted-foreground">{name?.note}</span>
      </p>
      <button
        type="button"
        data-home
        inert
        onClick={(event) => {
          event.stopPropagation();
          Object.assign(walk.current, { goal: { x: 0, y: 0 }, thrown: false });
        }}
        className="absolute bottom-5 left-1/2 z-10 flex h-11 -translate-x-1/2 translate-y-3 cursor-pointer items-center gap-2 rounded-full bg-foreground pr-5 pl-4 text-sm font-medium whitespace-nowrap text-background opacity-0 shadow-lg transition-[opacity,translate] duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring data-away:translate-y-0 data-away:opacity-100 motion-reduce:transition-none"
      >
        <ArrowUpIcon size={18} style={{ rotate: "var(--way)" }} />
        {back}
      </button>
    </div>
  );
}
