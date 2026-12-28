"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface PluggedInApp {
  id: string;
  name: string;
  /** What it does once it is plugged in. */
  line?: string;
  icon?: React.ReactNode;
  /** Of its cable. Any CSS color. */
  color?: string;
}

export interface PluggedInProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  apps: PluggedInApp[];
  /** Ids of the apps that are plugged in. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (ids: string[]) => void;
  /** What everything plugs into. */
  children: React.ReactNode;
  /** How far the cables hang through. 0 pulls them straight. */
  slack?: number;
  /** Of a cable, in pixels. */
  thickness?: number;
}

const COLORS = ["#f2bf4e", "#e98a6b", "#8fc0a3", "#8fb2e0", "#d9c7e8", "#d8cdbb"];
/** Points along a cable, and how far a plug reaches past the end of it. */
const [POINTS, PLUG] = [13, 30];
/** Two steps along a cable cover at least this much of the way. 2 would be a rod. */
const STIFF = 1.86;
const CSS = `@keyframes plugged-in-pulse { from { stroke-dashoffset: -1.02 } to { stroke-dashoffset: 0.14 } }
@keyframes plugged-in-ring { from { scale: 0.6; opacity: 0.9 } to { scale: 2.4; opacity: 0 } }`;

type Pose = [x: number, y: number, turn: number];
interface Wire {
  x: number[];
  y: number[];
  /** Where each point was a moment ago. What it has moved since is how fast it goes. */
  wasX: number[];
  wasY: number[];
  /** in the app, home in the hub, loose, held, or on its way to one of the first two. */
  state: "in" | "home" | "loose" | "held" | "going";
  goal: "in" | "home";
  /** Seconds it has been that way. */
  time: number;
  from: Pose;
  turn: number;
  /** Cable that has been let out, in pixels. */
  length: number;
  /** How far a plug leans out of the hub when somebody looks at its app. */
  peek: number;
}

/** The cables, as ropes: points that fall, held together by how far they may be apart. */
function createBoard(root: HTMLElement, count: number, calm: boolean) {
  const all = <T extends Element>(name: string) => [...root.querySelectorAll<T>(`[data-${name}]`)];
  const [groups, plugs, rows] = [all<SVGGElement>("wire"), all<HTMLElement>("plug"), all<HTMLElement>("app")];
  const zeros = () => Array.from({ length: POINTS }, () => 0);
  const wires = Array.from({ length: count }, (): Wire => ({ x: zeros(), y: zeros(), wasX: zeros(), wasY: zeros(), state: "home", goal: "home", time: 0, from: [0, 0, 0], turn: 0, length: 0, peek: 0 }));
  /** Where each cable leaves the hub, where it goes in, and which way that is. */
  let ends: { hub: [number, number]; app: [number, number]; way: number }[] = [];
  let [slack, looked, frame, last, owed, still, floor] = [1, -1, 0, 0, 0, 0, 0];
  const hand = { x: 0, y: 0 };

  const measure = () => {
    const box = root.getBoundingClientRect();
    const middle = (node: Element): [number, number] => {
      const { left, top, width, height } = node.getBoundingClientRect();
      return [left - box.left + width / 2, top - box.top + height / 2];
    };
    // One set of sockets for a narrow page and one for a wide one. Only one of them is on show.
    const sockets = all<HTMLElement>("socket").filter((node) => node.offsetParent);
    if (sockets.length < count) return false;
    floor = box.height + 40;
    ends = rows.map((row, i) => {
      const [hub, app] = [middle(sockets.find((node) => node.dataset.socket === String(i))!), middle(row.querySelector("[data-jack]")!)];
      return { hub, app, way: Math.sign(app[0] - hub[0]) || 1 };
    });
    return true;
  };

  /** Where the back of a plug is when it sits in its app, or at home in the hub. */
  const rest = (i: number, place: "in" | "home", short = 0): Pose => {
    const { hub, app, way } = ends[i];
    return place === "in" ? [app[0] - way * (PLUG + short), app[1], way < 0 ? Math.PI : 0] : [hub[0] + way * (5 + wires[i].peek), hub[1], way < 0 ? Math.PI : 0];
  };
  const pin = (wire: Wire, k: number, x: number, y: number) => {
    [wire.x[k], wire.y[k]] = [x, y];
  };
  const place = (wire: Wire, [x, y, turn]: Pose) => {
    wire.turn = turn;
    pin(wire, POINTS - 1, x, y);
    pin(wire, POINTS - 2, x - Math.cos(turn) * 9, y - Math.sin(turn) * 9);
  };
  const poseOf = (wire: Wire): Pose => [wire.x[POINTS - 1], wire.y[POINTS - 1], wire.turn];
  const become = (i: number, state: Wire["state"], goal = wires[i].goal) => {
    Object.assign(wires[i], { state, goal, time: 0, from: poseOf(wires[i]) });
    const live = state === "in";
    if (rows[i].hasAttribute("data-live") === live) return;
    for (const node of [rows[i], groups[i], ...all(`socket="${i}"`)]) node.toggleAttribute("data-live", live);
  };

  const step = (dt: number) => {
    let moved = 0;
    wires.forEach((wire, i) => {
      const { x, y, wasX, wasY } = wire;
      const { hub, way } = ends[i];
      wire.time += dt;
      const free = wire.state === "loose";
      const drag = free ? 0.994 : 0.972;
      for (let k = 0; k < POINTS; k++) {
        const [dx, dy] = [(x[k] - wasX[k]) * drag, (y[k] - wasY[k]) * drag];
        [wasX[k], wasY[k]] = [x[k], y[k]];
        x[k] += dx;
        y[k] += dy + 2600 * dt * dt;
      }

      wire.peek += ((looked === i && wire.state === "home" ? 14 : 0) - wire.peek) * 0.16;
      let pose: Pose | undefined;
      if (wire.state === "in" || wire.state === "home") pose = rest(i, wire.state);
      else if (wire.state === "held") {
        const turn = wire.turn + Math.atan2(Math.sin((way < 0 ? Math.PI : 0) - wire.turn), Math.cos((way < 0 ? Math.PI : 0) - wire.turn)) * 0.12;
        pose = [hand.x - Math.cos(turn) * 14, hand.y - Math.sin(turn) * 14, turn];
      } else if (wire.state === "going") {
        // Over to the front of the hole first, and then straight in.
        const t = Math.min(1, wire.time / (wire.goal === "in" ? 0.46 : 0.2));
        const [u, push] = [Math.min(1, t / 0.76), Math.max(0, (t - 0.76) / 0.24)];
        const ease = u * u * (3 - 2 * u);
        const to = rest(i, wire.goal, wire.goal === "in" ? 18 * (1 - push * push) : 0);
        const round = Math.atan2(Math.sin(to[2] - wire.from[2]), Math.cos(to[2] - wire.from[2]));
        const lift = wire.goal === "in" ? Math.sin(Math.PI * u) * Math.min(34, Math.abs(to[0] - wire.from[0]) * 0.3) : 0;
        pose = [wire.from[0] + (to[0] - wire.from[0]) * ease, wire.from[1] + (to[1] - wire.from[1]) * ease - lift, wire.from[2] + round * ease];
        if (t === 1) become(i, wire.goal);
      }

      // The hub lets out as much cable as it takes, and takes it back once the swinging is over.
      const reach = pose ? Math.hypot(pose[0] - hub[0], pose[1] - hub[1]) : 0;
      if (wire.state === "home") wire.length = reach;
      else if (pose) wire.length += (reach * (1 + 0.12 * slack) - wire.length) * (wire.state === "in" ? 0.1 : 0.3);
      else if (wire.time > 0.7) {
        wire.length -= 760 * dt;
        if (wire.length < 26) become(i, "going", "home");
      }

      const part = Math.max(0.01, wire.length) / (POINTS - 1);
      for (let round = 0; round < 14; round++) {
        pin(wire, 0, hub[0], hub[1]);
        // It leaves the hub straight, the way a real one does.
        pin(wire, 1, hub[0] + way * Math.min(9, wire.length), hub[1]);
        if (pose) place(wire, pose);
        for (let k = 1; k < POINTS - 1; k++) {
          const [dx, dy] = [x[k + 1] - x[k], y[k + 1] - y[k]];
          const far = Math.hypot(dx, dy) || 1e-6;
          if (far <= part) continue;
          const pull = (far - part) / far;
          // The plug is heavier than the cable, and pinned points do not give at all.
          const [a, b] = k === 1 ? [0, 1] : pose && k === POINTS - 2 ? [0, 0] : pose && k === POINTS - 3 ? [1, 0] : k === POINTS - 2 ? [0.8, 0.2] : [0.5, 0.5];
          x[k] += dx * pull * a;
          y[k] += dy * pull * a;
          x[k + 1] -= dx * pull * b;
          y[k + 1] -= dy * pull * b;
        }
        // It will not bend sharply, or go through the hub, or through the floor.
        for (let k = 0; k < POINTS - 2; k++) {
          const [dx, dy] = [x[k + 2] - x[k], y[k + 2] - y[k]];
          const far = Math.hypot(dx, dy) || 1e-6;
          if (far >= part * STIFF) continue;
          const push = ((part * STIFF - far) / far) * 0.4;
          if (k > 1) [x[k], y[k]] = [x[k] - dx * push, y[k] - dy * push];
          if (!pose || k < POINTS - 4) [x[k + 2], y[k + 2]] = [x[k + 2] + dx * push, y[k + 2] + dy * push];
        }
        if (free)
          for (let k = 2; k < POINTS; k++) {
            x[k] = way < 0 ? Math.min(x[k], hub[0] - 5) : Math.max(x[k], hub[0] + 5);
            y[k] = Math.min(y[k], floor);
          }
      }
      if (free) wire.turn = Math.atan2(y[POINTS - 1] - y[POINTS - 3], x[POINTS - 1] - x[POINTS - 3]);
      if (wire.state !== "in" && wire.state !== "home") moved = 9;
      for (let k = 2; k < POINTS; k++) moved = Math.max(moved, Math.abs(x[k] - wasX[k]) + Math.abs(y[k] - wasY[k]));
    });
    return moved;
  };

  const draw = () =>
    wires.forEach((wire, i) => {
      const { x, y } = wire;
      let line = `M${x[0].toFixed(1)} ${y[0].toFixed(1)}`;
      for (let k = 1; k < POINTS - 1; k++) line += `Q${x[k].toFixed(1)} ${y[k].toFixed(1)} ${((x[k] + x[k + 1]) / 2).toFixed(1)} ${((y[k] + y[k + 1]) / 2).toFixed(1)}`;
      const [shade, ...paths] = groups[i].children;
      const reach = (far: number) => `${(x[POINTS - 1] + Math.cos(wire.turn) * far).toFixed(1)} ${(y[POINTS - 1] + Math.sin(wire.turn) * far).toFixed(1)}`;
      shade.setAttribute("d", `M${reach(14)}L${reach(19)}`);
      for (const path of paths) path.setAttribute("d", `${line}L${reach(0)}`);
      plugs[i].style.transform = `translate(${x[POINTS - 1].toFixed(1)}px, ${y[POINTS - 1].toFixed(1)}px) rotate(${wire.turn.toFixed(3)}rad)`;
      plugs[i].style.opacity = "1";
    });

  const run = (now: number) => {
    // 120 steps a second, on a slow screen as well as on a fast one. A long pause is not made up for.
    owed = Math.min(owed + (now - last) * 0.12, 30);
    last = now;
    for (; owed >= 1; owed--) still = step(1 / 120) < 0.025 ? still + 1 : 0;
    draw();
    // Nothing is drawn while nothing moves.
    frame = still < 60 ? requestAnimationFrame(run) : 0;
  };
  let seen = false;
  const wake = () => {
    still = 0;
    if (frame || !seen || calm || !ends.length) return;
    last = performance.now();
    frame = requestAnimationFrame(run);
  };
  /** Straight to where it all ends up. */
  const settle = () => {
    if (!ends.length) return;
    wires.forEach((wire, i) => {
      if (wire.state === "held") return;
      become(i, wire.goal);
      const pose = rest(i, wire.goal);
      for (let k = 0; k < POINTS; k++) {
        const t = k / (POINTS - 1);
        pin(wire, k, ends[i].hub[0] + (pose[0] - ends[i].hub[0]) * t, ends[i].hub[1] + (pose[1] - ends[i].hub[1]) * t);
        [wire.wasX[k], wire.wasY[k]] = [wire.x[k], wire.y[k]];
      }
    });
    for (let i = 0; i < 260; i++) step(1 / 120);
    draw();
  };

  return {
    measure,
    settle,
    wake,
    wires,
    /** In sight, or not. */
    look(now: boolean) {
      seen = now;
      if (now) return wake();
      cancelAnimationFrame(frame);
      frame = 0;
    },
    set(i: number, goal: "in" | "home", wait = 0) {
      const wire = wires[i];
      if (wire.goal === goal && wire.state !== "held") return;
      if (goal === "in") {
        become(i, "going", "in");
        wire.time = -wait;
      } else if (wire.state === "in") {
        become(i, "loose", "home");
        // It comes out with a tug.
        for (const k of [POINTS - 1, POINTS - 2]) [wire.wasX[k], wire.wasY[k]] = [wire.x[k] + ends[i].way * 2.6, wire.y[k] + 0.8];
      } else become(i, wire.state === "held" ? "loose" : "going", "home");
      wake();
    },
    slack(next: number) {
      slack = next;
      wake();
    },
    /** Somebody is looking at this app. */
    peek(i: number) {
      looked = i;
      wake();
    },
    hold(i: number, x: number, y: number) {
      Object.assign(hand, { x, y });
      if (wires[i].state !== "held") become(i, "held");
      if (calm) {
        for (let n = 0; n < 4; n++) step(1 / 120);
        draw();
      }
      wake();
    },
    /** A hand going through the cables takes them along for a bit. */
    brush(x: number, y: number, dx: number, dy: number) {
      let hit = false;
      for (const wire of wires)
        if (wire.state === "in" || wire.state === "loose")
          for (let k = 2; k < POINTS - 2; k++) {
            const near = 1 - Math.hypot(wire.x[k] - x, wire.y[k] - y) / 26;
            if (near <= 0) continue;
            hit = true;
            wire.x[k] += between(dx, -14, 14) * near * 0.35;
            wire.y[k] += between(dy, -14, 14) * near * 0.35;
          }
      if (hit) wake();
    },
    /** Whether the plug is over its app. */
    over(i: number) {
      const box = root.getBoundingClientRect();
      const { left, right, top, bottom } = rows[i].getBoundingClientRect();
      const [x, y] = [hand.x + box.left, hand.y + box.top];
      return x > left - 30 && x < right + 30 && y > top - 16 && y < bottom + 16;
    },
  };
}

const between = (n: number, from: number, to: number) => Math.min(Math.max(n, from), to);

/** Everything your product works with, as cables you plug in. They hang, swing and fall like cables. */
export function PluggedIn({ apps, value, defaultValue = [], onValueChange, children, slack = 1, thickness = 6, className, ref, ...props }: PluggedInProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const board = React.useRef<ReturnType<typeof createBoard>>(null);
  const drag = React.useRef({ app: -1, x: 0, y: 0, moved: false });
  const [own, setOwn] = React.useState(defaultValue);
  const on = value ?? own;
  const wired = apps.map((app, n) => ({ ...app, color: app.color ?? COLORS[n % COLORS.length] }));
  const half = Math.ceil(apps.length / 2);
  const ids = apps.map(({ id }) => id).join("\n");

  const change = (id: string, next: boolean) => {
    if (on.includes(id) === next) return;
    const ids = next ? [...on, id] : on.filter((one) => one !== id);
    if (value === undefined) setOwn(ids);
    onValueChange?.(ids);
  };

  const sync = React.useEffectEvent((wait: number) => {
    let turn = 0;
    apps.forEach(({ id }, i) => board.current!.set(i, on.includes(id) ? "in" : "home", on.includes(id) ? turn++ * wait : 0));
  });
  React.useEffect(() => {
    const node = root.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const now = createBoard(node, ids ? ids.split("\n").length : 0, calm.matches);
    board.current = now;
    let ready = false;
    const place = () => {
      if (!now.measure()) return;
      if (!ready || calm.matches) now.settle();
      now.wake();
      ready = true;
    };
    const size = new ResizeObserver(place);
    size.observe(node);
    // They plug themselves in when you get there, one after the other.
    const sight = new IntersectionObserver(
      ([entry]) => {
        place();
        now.look(entry.isIntersecting);
        if (entry.isIntersecting && ready) sync(0.13);
        if (calm.matches && ready) now.settle();
      },
      { threshold: 0.15 },
    );
    sight.observe(node);
    return () => {
      size.disconnect();
      sight.disconnect();
      now.look(false);
      board.current = null;
    };
  }, [ids]);
  React.useEffect(() => board.current?.slack(slack), [slack, ids]);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) return void (first.current = false);
    sync(0);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) board.current!.settle();
  }, [on]);

  const at = (event: React.PointerEvent) => {
    const { left, top } = root.current!.getBoundingClientRect();
    return [event.clientX - left, event.clientY - top] as const;
  };
  const release = (keep: boolean) => {
    const { app, moved } = drag.current;
    if (app < 0) return;
    drag.current.app = -1;
    const { id } = apps[app];
    const now = on.includes(id);
    const next = !keep ? now : moved ? board.current!.over(app) : !now;
    if (moved || !keep) board.current!.set(app, next ? "in" : "home");
    change(id, next);
  };

  return (
    <div
      ref={root}
      onPointerMove={(event) => {
        const [x, y] = at(event);
        const { app } = drag.current;
        if (app >= 0) {
          drag.current.moved ||= Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y) > 4;
          if (drag.current.moved) board.current?.hold(app, x, y);
        } else if (event.pointerType === "mouse") board.current?.brush(x, y, event.movementX, event.movementY);
      }}
      className={cn("@container/plugs relative isolate", className)}
      {...props}
    >
      <style href="plugged-in" precedence="component">
        {CSS}
      </style>
      <div className="flex flex-col gap-3 @2xl/plugs:block">
        <div className="rounded-3xl bg-foreground p-5 text-background @2xl/plugs:absolute @2xl/plugs:inset-0 @2xl/plugs:m-auto @2xl/plugs:flex @2xl/plugs:h-fit @2xl/plugs:min-h-64 @2xl/plugs:w-44 @4xl/plugs:w-56 @2xl/plugs:flex-col @2xl/plugs:justify-center @2xl/plugs:px-7 @4xl/plugs:px-9">
          {children}
          {apps.map(({ id }, i) => {
            const [k, side] = i < half ? [i, half] : [i - half, apps.length - half];
            return <Socket key={id} n={i} color={wired[i].color} className={cn("hidden @2xl/plugs:block", i < half ? "left-0" : "right-0 -scale-x-100")} top={`calc(50% + ${(k - (side - 1) / 2) * 3}rem)`} />;
          })}
        </div>
        <div className="relative">
          <ul
            className="grid auto-rows-fr gap-2.5 pr-26 @2xl/plugs:grid-flow-col @2xl/plugs:grid-cols-2 @2xl/plugs:grid-rows-(--rows) @2xl/plugs:gap-x-[20rem] @4xl/plugs:gap-x-[27rem] @5xl/plugs:gap-x-[34rem] @2xl/plugs:pr-0"
            style={{ "--rows": `repeat(${half}, minmax(0, 1fr))` } as React.CSSProperties}
          >
            {wired.map(({ id, name, line, icon, color }, n) => (
              <li key={id} data-app="" className="group/app relative" style={{ "--wire": color } as React.CSSProperties}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on.includes(id)}
                  onClick={() => change(id, !on.includes(id))}
                  onPointerEnter={() => board.current?.peek(n)}
                  onPointerLeave={() => board.current?.peek(-1)}
                  onFocus={() => board.current?.peek(n)}
                  onBlur={() => board.current?.peek(-1)}
                  className={cn(
                    "flex size-full items-center gap-3 rounded-3xl border bg-card p-[11px] pr-4 text-left text-card-foreground transition-colors outline-none hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/60",
                    n >= half && "@2xl/plugs:pr-[11px] @2xl/plugs:pl-4",
                  )}
                >
                  {icon && (
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground transition-colors duration-300 group-data-live/app:bg-(--wire) group-data-live/app:text-[#1b1a17]">{icon}</span>
                  )}
                  <span className="min-w-0 wrap-anywhere">
                    <span className="block font-medium">{name}</span>
                    {line && <span className="block text-sm leading-snug text-muted-foreground">{line}</span>}
                  </span>
                </button>
                <span
                  aria-hidden
                  data-jack=""
                  className={cn("pointer-events-none absolute inset-y-0 -right-2.5 my-auto grid size-5 place-items-center rounded-full border bg-background", n >= half && "@2xl/plugs:right-auto @2xl/plugs:-left-2.5")}
                >
                  <span className="size-2 rounded-full bg-foreground/80" />
                  <span className="absolute inset-0 rounded-full border-2 border-(--wire) opacity-0 group-data-live/app:motion-safe:animate-[plugged-in-ring_.6s_ease-out]" />
                </span>
              </li>
            ))}
          </ul>
          {/* On a narrow page the hub reaches down along the side. */}
          <div
            aria-hidden
            className="absolute inset-y-0 right-0 w-10 rounded-b-3xl bg-foreground before:absolute before:inset-x-0 before:-top-12 before:h-12 before:bg-foreground after:absolute after:-top-3 after:-left-5 after:size-5 after:bg-[radial-gradient(circle_at_0_100%,transparent_1.22rem,var(--foreground)_1.25rem)] @2xl/plugs:hidden"
          >
            {wired.map(({ id, color }, n) => (
              <Socket key={id} n={n} color={color} className="left-0" top={`${((n + 0.5) / apps.length) * 100}%`} />
            ))}
          </div>
        </div>
      </div>
      <svg aria-hidden className="pointer-events-none absolute inset-0 z-1 size-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {wired.map(({ id, color }) => (
          <g key={id} data-wire="" className="group/wire" strokeWidth={thickness} style={{ "--wire": color } as React.CSSProperties}>
            <path transform={`translate(0 ${thickness + 1})`} strokeWidth={13} className="stroke-black/10 dark:stroke-black/40" />
            <path transform={`translate(0 ${thickness + 1})`} className="stroke-black/10 dark:stroke-black/40" />
            <path className="stroke-[color-mix(in_oklab,var(--wire)_80%,#1b1a17)]" />
            <path transform={`translate(0 ${-thickness * 0.12})`} strokeWidth={thickness * 0.72} className="stroke-(--wire)" />
            <path pathLength={1} strokeWidth={thickness * 0.72} strokeDasharray="0.12 2" strokeDashoffset={0.14} className="stroke-white group-data-live/wire:motion-safe:animate-[plugged-in-pulse_.8s_.05s_ease-in]" />
          </g>
        ))}
      </svg>
      {wired.map(({ id, color }, n) => (
        <span
          key={id}
          aria-hidden
          data-plug=""
          onPointerDown={(event) => {
            if (event.button) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { app: n, x: event.clientX, y: event.clientY, moved: false };
          }}
          onPointerUp={() => release(true)}
          onPointerCancel={() => release(false)}
          className="absolute top-0 left-0 z-2 h-0 w-0 cursor-grab touch-pan-y opacity-0 will-change-transform select-none before:absolute before:-inset-y-5 before:-left-2 before:w-11 active:cursor-grabbing @2xl/plugs:touch-none"
          style={{ "--wire": color } as React.CSSProperties}
        >
          <span className={cn("absolute top-0 left-0 flex h-0 w-8 items-center", n < half ? "-scale-y-100" : "@max-2xl/plugs:-scale-y-100")}>
            <span className="h-2 w-2 shrink-0 rounded-l-xs bg-[color-mix(in_oklab,var(--wire)_70%,#1b1a17)]" />
            <span className="h-4 w-4 shrink-0 rounded-sm bg-(--wire) shadow-[inset_0_-3px_0_rgb(0_0_0/0.16),inset_0_2px_0_rgb(255_255_255/0.35)]" />
            <span className="h-1.5 w-2 shrink-0 rounded-r-xs bg-linear-to-b from-neutral-300 to-neutral-500" />
          </span>
        </span>
      ))}
    </div>
  );
}

/** Where a cable leaves the hub, with a lamp that says it is plugged in at the other end. */
function Socket({ n, color, top, className }: { n: number; color: string; top: string; className?: string }) {
  return (
    <span aria-hidden data-socket={n} className={cn("group/socket absolute size-0", className)} style={{ top, "--wire": color } as React.CSSProperties}>
      <span className="absolute -top-1 left-3 size-2 rounded-full bg-background/20 transition-[background-color,box-shadow] duration-300 group-data-live/socket:bg-(--wire) group-data-live/socket:shadow-[0_0_12px_2px_var(--wire)]" />
    </span>
  );
}
