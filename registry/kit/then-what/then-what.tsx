"use client";

import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { CheckIcon, LoaderIcon, PlusIcon, RedoIcon, SplitIcon, TrashIcon, UndoIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ThenWhatStep {
  id: string;
  /** Id of one of the `kinds`. */
  kind: string;
  title: string;
  note?: string;
  /** The ways it can go from here. They come back together for the step after it. */
  paths?: { name: string; steps: ThenWhatStep[] }[];
}

export interface ThenWhatKind {
  id: string;
  /** What a new one is called until somebody says otherwise. */
  name: string;
  /** What it does, for the menu. */
  line?: string;
  icon?: React.ReactNode;
  /** Behind the icon. Any CSS color. */
  color?: string;
  /** Names of the paths a new one starts out with. */
  paths?: string[];
  /** Nothing comes after it. */
  last?: boolean;
  /** Never offered in the menu, like the thing that sets it all off. */
  hidden?: boolean;
}

export type ThenWhatState = "running" | "done" | "failed" | number;

export interface ThenWhatProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  kinds: ThenWhatKind[];
  /** The steps, if you keep them yourself. The first one sets it all off, and stays first. */
  steps?: ThenWhatStep[];
  defaultSteps?: ThenWhatStep[];
  onStepsChange?: (steps: ThenWhatStep[]) => void;
  /** Id of the step that is picked, for showing its settings next to all this. */
  picked?: string | null;
  defaultPicked?: string | null;
  onPickedChange?: (id: string | null) => void;
  /** How far a run has come, by id of the step. One with paths is done with the number of the path it took. */
  run?: Record<string, ThenWhatState>;
  /** Only to look at, not to change. */
  locked?: boolean;
  /** Paths next to each other, or under each other. "auto" goes by the room there is. */
  spread?: "auto" | "beside" | "below";
  /** Between one step and the next, in pixels. */
  gap?: number;
  /** What it asks where a step could go. */
  question?: string;
}

/** A list of steps, and a place in it. The main list is called "", one in a path "id/0", "id/1" and so on. */
type Place = [list: string, at: number];
interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where the wires come in and go out, from its left. */
  rail: number;
}
interface Wire {
  id: string;
  from: string;
  to: string;
  how: "down" | "fork" | "join" | "turn";
}
interface Plan {
  spots: Record<string, Spot>;
  wires: Wire[];
  width: number;
  height: number;
}

const COLORS = ["#d9c7e8", "#f2bf4e", "#8fb2e0", "#8fc0a3", "#e98a6b", "#d8cdbb"];
/** A step, at its widest and at its narrowest, the name of a path, and how far apart things stay. */
const [WIDE, SLIM, TALL, NAME, APART, EDGE] = [248, 204, 64, 28, 28, 4];
/** In a narrow place: how far a path goes in, and the line under the icons. */
const [INDENT, RAIL] = [44, 32];

/** Goes over every list there is, from the inside out. */
const over = (steps: ThenWhatStep[], edit: (list: ThenWhatStep[], key: string) => ThenWhatStep[], key = ""): ThenWhatStep[] =>
  edit(
    steps.map((step) => (step.paths ? { ...step, paths: step.paths.map((path, n) => ({ ...path, steps: over(path.steps, edit, `${step.id}/${n}`) })) } : step)),
    key,
  );
const put = (steps: ThenWhatStep[], [list, at]: Place, step: ThenWhatStep) => over(steps, (one, key) => (key === list ? one.toSpliced(at, 0, step) : one));
const take = (steps: ThenWhatStep[], id: string) => over(steps, (one) => one.filter((step) => step.id !== id));
const edit = (steps: ThenWhatStep[], id: string, change: (step: ThenWhatStep) => ThenWhatStep) => over(steps, (one) => one.map((step) => (step.id === id ? change(step) : step)));
const all = (steps: ThenWhatStep[]): ThenWhatStep[] => steps.flatMap((step) => [step, ...(step.paths ?? []).flatMap((path) => all(path.steps))]);
const locate = (steps: ThenWhatStep[], id: string) => {
  let place: Place = ["", 0];
  over(steps, (list, key) => {
    const at = list.findIndex((step) => step.id === id);
    if (at >= 0) place = [key, at];
    return list;
  });
  return place;
};
/** Everywhere a step could go, from top to bottom. */
const places = (steps: ThenWhatStep[], last: Set<string>, ender: boolean, key = ""): Place[] => [
  ...(key && (!ender || !steps.length) ? [[key, 0] satisfies Place] : []),
  ...steps.flatMap((step, at) => [
    ...(step.paths ?? []).flatMap((path, n) => places(path.steps, last, ender, `${step.id}/${n}`)),
    ...(last.has(step.kind) || (ender && at < steps.length - 1) ? [] : [[key, at + 1] satisfies Place]),
  ]),
];
/** How many steps it is across. */
const columns = (list: ThenWhatStep[]): number => Math.max(1, ...list.map(({ paths = [] }) => paths.reduce((sum, path) => sum + columns(path.steps), 0)));

/** Where everything goes. Paths side by side with the steps centered under each other, or all of it as an outline. */
function draw(steps: ThenWhatStep[], { beside, wide, room, gap, last }: { beside: boolean; wide: number; room: number; gap: number; last: Set<string> }): Plan {
  const spots: Plan["spots"] = {};
  const wires: Wire[] = [];
  const set = (id: string, x: number, y: number, w = 0, h = 0, rail = 0) => {
    spots[id] = { x, y, w, h, rail };
  };
  const wire = (from: string | undefined, to: string, how: Wire["how"] = "down") => {
    if (from) wires.push({ id: `${from}>${to}`, from, to, how });
  };
  const rail = beside ? 0 : RAIL;
  const width = (list: ThenWhatStep[]) => columns(list) * (wide + APART) - APART;

  /** Puts a list under each other. Says how far down it got, and what the next wire comes out of, if there is one. */
  const lay = (list: ThenWhatStep[], x: number, top: number, start?: string): [y: number, from?: string] => {
    let [y, from] = [top, start];
    const w = beside ? Math.min(WIDE, width(list)) : Math.min(400, room - x - EDGE);
    for (const step of list) {
      set(step.id, beside ? x - w / 2 : x, y, w, TALL, beside ? w / 2 : RAIL);
      wire(from, step.id);
      from = last.has(step.kind) ? undefined : step.id;
      y += TALL;
      if (step.paths?.length) {
        let left = x - width([step]) / 2;
        let low = y;
        const ends = step.paths.map((path, n) => {
          const name = `${step.id}/${n}`;
          const middle = beside ? left + width(path.steps) / 2 : x + INDENT;
          left += width(path.steps) + APART;
          const down = beside ? y + 40 : low + (n ? 2 : 16);
          set(name, middle, down, 0, NAME, rail);
          set(`+${name}`, middle + rail, down + NAME + gap / 2);
          wire(step.id, name, beside ? "fork" : "turn");
          const [end, out] = lay(path.steps, middle, down + NAME + gap, name);
          low = Math.max(low, end);
          return out;
        });
        const open = ends.filter((end) => end !== undefined);
        if (beside) {
          const join = `${step.id}/join`;
          set(join, x, low, 0, 12);
          for (const end of open) wire(end, join, "join");
          from = open.length ? join : undefined;
          y = low + 12;
        } else {
          for (const end of open) wire(end, `+${end}`);
          from = open.length ? step.id : undefined;
          y = low + 10 - gap / 2;
        }
      }
      if (from) set(`+${step.id}`, x + rail, y + gap / 2);
      y += gap;
    }
    return [y, from];
  };

  const across = beside ? Math.max(room, width(steps) + EDGE * 2) : room;
  const x = beside ? across / 2 : EDGE;
  const [low, from] = lay(steps, x, EDGE);
  if (from || !steps.length) {
    set("end", x, low, 0, 44, rail);
    wire(from, "end");
  }
  return { spots, wires, width: across, height: from || !steps.length ? low + 44 + EDGE : low - gap + EDGE };
}

/** A wire, from the bottom of one thing to the top of the next. It only takes square corners, a little rounded. */
function route(a: Spot, b: Spot, how: Wire["how"]) {
  const [ax, ay, bx] = [a.x + a.rail, a.y + a.h, b.x + b.rail];
  const n = (value: number) => value.toFixed(1);
  if (how === "turn") {
    const by = b.y + b.h / 2;
    const r = Math.max(0, Math.min(12, by - ay, b.x - ax));
    return `M${n(ax)} ${n(ay)}V${n(by - r)}Q${n(ax)} ${n(by)} ${n(ax + r)} ${n(by)}H${n(b.x)}`;
  }
  const by = how === "join" ? b.y + b.h : b.y;
  if (Math.abs(bx - ax) < 0.5) return `M${n(ax)} ${n(ay)}V${n(by)}`;
  const middle = how === "fork" ? ay + 20 : how === "join" ? b.y : (ay + by) / 2;
  const r = Math.max(0, Math.min(12, Math.abs(bx - ax) / 2, middle - ay, by - middle));
  const s = Math.sign(bx - ax) * r;
  return `M${n(ax)} ${n(ay)}V${n(middle - r)}Q${n(ax)} ${n(middle)} ${n(ax + s)} ${n(middle)}H${n(bx - s)}Q${n(bx)} ${n(middle)} ${n(bx)} ${n(middle + r)}V${n(by)}`;
}

/** Everything glides to where the plan wants it, and the wires hold on. */
function createMover(field: HTMLElement) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const shown = new Map<string, Spot>();
  const lift = { id: "", x: 0, y: 0 };
  let [plan, layout, frame, before] = [null as Plan | null, "", 0, 0];
  let nodes: HTMLElement[] = [];
  let lines: SVGPathElement[] = [];
  let wires = new Map<string, Wire>();
  let hand: (() => { x: number; y: number }) | null = null;

  const paint = () => {
    for (const node of nodes) {
      const spot = shown.get(node.dataset.spot!);
      const [x, y] = node.dataset.spot === lift.id ? [lift.x, lift.y] : [0, 0];
      if (spot) node.style.transform = `translate(${(spot.x + x).toFixed(1)}px, ${(spot.y + y).toFixed(1)}px)`;
    }
    for (const line of lines) {
      const wire = wires.get(line.dataset.wire!);
      if (wire) line.setAttribute("d", route(shown.get(wire.from)!, shown.get(wire.to)!, wire.how));
    }
  };
  const run = (now: number) => {
    const ease = calm.matches ? 1 : 1 - Math.exp(-Math.max(0, now - before) * 0.016);
    before = now;
    let far = 0;
    for (const [id, goal] of Object.entries(plan?.spots ?? {})) {
      const spot = shown.get(id)!;
      far = Math.max(far, Math.abs(goal.x - spot.x), Math.abs(goal.y - spot.y));
      spot.x += (goal.x - spot.x) * ease;
      spot.y += (goal.y - spot.y) * ease;
    }
    const own = shown.get(lift.id);
    if (hand && own) {
      const { x, y } = hand();
      Object.assign(lift, { x: x - own.x, y: y - own.y });
    } else Object.assign(lift, { x: lift.x * (1 - ease), y: lift.y * (1 - ease) });
    far = Math.max(far, Math.abs(lift.x), Math.abs(lift.y));
    const there = far < 0.3 && !hand;
    if (there) {
      for (const [id, goal] of Object.entries(plan?.spots ?? {})) shown.set(id, { ...goal });
      Object.assign(lift, { x: 0, y: 0 });
    }
    paint();
    frame = there ? 0 : requestAnimationFrame(run);
  };
  const wake = () => {
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(run);
  };

  return {
    go(next: Plan, how: string) {
      // A different width is no reason to glide.
      const jump = how !== layout || calm.matches;
      const old = new Set(shown.keys());
      // When it gets too wide for its place, it opens on the first step.
      if (jump && next.width > field.clientWidth && (plan?.width ?? 0) <= field.clientWidth) field.scrollLeft = (next.width - field.clientWidth) / 2;
      [plan, layout, wires] = [next, how, new Map(next.wires.map((wire) => [wire.id, wire]))];
      nodes = [...field.querySelectorAll<HTMLElement>("[data-spot]")];
      lines = [...field.querySelectorAll<SVGPathElement>("[data-wire]")];
      for (const id of old) if (!next.spots[id]) shown.delete(id);
      for (const [id, goal] of Object.entries(next.spots)) {
        const was = shown.get(id);
        shown.set(id, was && !jump ? { ...goal, x: was.x, y: was.y } : { ...goal });
      }
      if (!jump) for (const node of nodes) if (!old.has(node.dataset.spot!)) node.firstElementChild?.animate([{ opacity: 0, scale: 0.9 }, {}], { duration: 240, easing: "cubic-bezier(0.3, 0.9, 0.2, 1)" });
      paint();
      wake();
    },
    /** Carries one of them, at wherever `where` says. */
    hold(id: string, where: () => { x: number; y: number }) {
      lift.id = id;
      hand = where;
      wake();
    },
    drop() {
      hand = null;
    },
    /** A copy of them fades where they were, while the rest closes up. */
    leave(ids: string[], attic: HTMLElement) {
      if (calm.matches) return;
      for (const node of nodes.filter(({ dataset }) => ids.includes(dataset.spot!))) {
        const copy = node.cloneNode(true) as HTMLElement;
        delete copy.dataset.spot;
        attic.append(copy);
        copy.firstElementChild!.animate([{}, { opacity: 0, scale: 0.92 }], { duration: 170, easing: "ease-in", fill: "forwards" }).onfinish = () => copy.remove();
      }
    },
    stop: () => cancelAnimationFrame(frame),
  };
}

/** What happens, and then what. You say the next step, and it draws itself: nothing to line up, nothing to untangle. */
export function ThenWhat({
  ref,
  kinds,
  steps: controlled,
  defaultSteps = [],
  onStepsChange,
  picked: pickedOutside,
  defaultPicked = null,
  onPickedChange,
  run,
  locked = false,
  spread = "auto",
  gap = 40,
  question = "Then what?",
  className,
  onKeyDown,
  ...props
}: ThenWhatProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const attic = React.useRef<HTMLDivElement>(null);
  const mover = React.useRef<ReturnType<typeof createMover>>(null);
  const stop = React.useRef<(() => void) | null>(null);
  /** Who gets the focus once the next picture is drawn. */
  const focus = React.useRef<string | null>(null);
  const chosen = React.useRef(false);
  const help = React.useId();
  const [inner, setInner] = React.useState(defaultSteps);
  const [own, setOwn] = React.useState(defaultPicked);
  const [past, setPast] = React.useState<ThenWhatStep[][]>([]);
  const [future, setFuture] = React.useState<ThenWhatStep[][]>([]);
  const [room, setRoom] = React.useState(0);
  const [held, setHeld] = React.useState<{ id: string; steps: ThenWhatStep[] } | null>(null);
  const [active, setActive] = React.useState("");
  const [naming, setNaming] = React.useState<{ key: string; fresh?: boolean } | null>(null);
  const [ask, setAsk] = React.useState<{ place: Place; from: Element; open: boolean } | null>(null);
  const [said, setSaid] = React.useState("");

  const steps = controlled ?? inner;
  const picked = pickedOutside === undefined ? own : pickedOutside;
  const every = all(steps);
  const tab = every.some(({ id }) => id === active) ? active : steps[0]?.id;
  const last = new Set(kinds.filter((kind) => kind.last).map(({ id }) => id));
  // Steps get a little narrower before paths go under each other.
  const wide = Math.min(WIDE, Math.floor((room - EDGE * 2 + APART) / columns(steps)) - APART);
  const beside = spread === "auto" ? wide >= SLIM : spread === "beside";
  const paper = { beside, wide: Math.max(SLIM, wide), room, gap, last };
  const plan = draw(held?.steps ?? steps, paper);
  const { spots } = plan;
  if (held) spots.landing = { ...spots[held.id] };

  const face = (id = "") => root.current?.querySelector<HTMLElement>(`[data-face="${CSS.escape(id)}"]`);

  React.useLayoutEffect(() => {
    const node = root.current!;
    const now = createMover(node);
    mover.current = now;
    const size = new ResizeObserver(() => setRoom(node.clientWidth));
    size.observe(node);
    return () => {
      size.disconnect();
      now.stop();
      stop.current?.();
      mover.current = null;
    };
  }, []);
  React.useLayoutEffect(() => {
    mover.current?.go(plan, `${beside} ${room}`);
    const next = focus.current;
    focus.current = null;
    if (next) (face(next) ?? face(tab))?.focus();
  });

  /** What a run has been through so far: the steps, the paths it took, and where they came back together. */
  const seen = new Set<string>();
  const follow = (list: ThenWhatStep[]): boolean =>
    list.every((step) => {
      const state = run?.[step.id];
      if (state === undefined) return false;
      seen.add(step.id);
      const path = typeof state === "number" && step.paths?.[state];
      if (!path) return state === "done";
      seen.add(`${step.id}/${state}`);
      const through = follow(path.steps);
      if (through) seen.add(`${step.id}/join`);
      return through;
    });
  const running = Boolean(run && Object.keys(run).length);
  if (running && follow(steps)) seen.add("end");

  const show = (next: ThenWhatStep[], words: string) => {
    setInner(next);
    onStepsChange?.(next);
    setSaid(words);
  };
  const save = (next: ThenWhatStep[], words: string) => {
    setPast([...past.slice(-99), steps]);
    setFuture([]);
    show(next, words);
  };
  const undo = () => {
    const before = past.at(-1);
    if (!before) return;
    setPast(past.slice(0, -1));
    setFuture([steps, ...future]);
    show(before, "Undone");
  };
  const redo = () => {
    const [next, ...rest] = future;
    if (!next) return;
    setPast([...past, steps]);
    setFuture(rest);
    show(next, "Done again");
  };
  const pick = (id: string | null) => {
    setOwn(id);
    if (id !== picked) onPickedChange?.(id);
  };

  const add = (kind: ThenWhatKind) => {
    if (!ask) return;
    let n = every.length + 1;
    while (every.some(({ id }) => id === `step-${n}`)) n++;
    const step: ThenWhatStep = { id: `step-${n}`, kind: kind.id, title: kind.name, ...(kind.paths && { paths: kind.paths.map((name) => ({ name, steps: [] })) }) };
    chosen.current = true;
    save(put(steps, ask.place, step), `Added “${kind.name}”`);
    setNaming({ key: step.id, fresh: true });
    setActive(step.id);
    pick(step.id);
  };
  const remove = (step: ThenWhatStep) => {
    if (step.id === steps[0].id) return;
    const gone = all([step]).flatMap(({ id, paths = [] }) => [id, `+${id}`, ...paths.flatMap((_, n) => [`${id}/${n}`, `+${id}/${n}`])]);
    if (attic.current) mover.current?.leave(gone, attic.current);
    const near = every[every.findIndex(({ id }) => id === step.id) - 1].id;
    const under = all([step]).length - 1;
    save(take(steps, step.id), `Took out “${step.title}”${under ? ` and ${under} more under it` : ""}`);
    setActive(near);
    focus.current = near;
    if (picked && gone.includes(picked)) pick(null);
  };
  const widen = ({ id, paths = [] }: ThenWhatStep) => {
    save(
      edit(steps, id, (one) => ({ ...one, paths: [...paths, { name: "Otherwise", steps: [] }] })),
      "Added a path",
    );
    setNaming({ key: `${id}/${paths.length}`, fresh: true });
  };
  const cut = (step: ThenWhatStep, n: number) => {
    setNaming(null);
    focus.current = step.id;
    save(
      edit(steps, step.id, (one) => ({ ...one, paths: one.paths!.toSpliced(n, 1) })),
      `Took out the path “${step.paths![n].name}”`,
    );
  };
  const rename = (text: string, stay: boolean) => {
    if (!naming) return;
    const { key, fresh } = naming;
    const name = text.trim();
    setNaming(null);
    if (stay) focus.current = key;
    const next = over(steps, (list) => list.map((step) => (step.id === key ? { ...step, title: name } : { ...step, ...(step.paths && { paths: step.paths.map((path, n) => (`${step.id}/${n}` === key ? { ...path, name } : path)) }) })));
    if (!name || JSON.stringify(next) === JSON.stringify(steps)) return;
    // Naming what you just added is still the same change.
    if (fresh) show(next, `Called it “${name}”`);
    else save(next, `Called it “${name}”`);
  };
  const move = (step: ThenWhatStep, by: number) => {
    const rest = take(steps, step.id);
    const options = places(rest, last, last.has(step.kind));
    const next = options[options.findIndex((place) => String(place) === String(locate(steps, step.id))) + by];
    if (!next || step.id === steps[0].id) return;
    focus.current = step.id;
    save(put(rest, next, step), `Moved “${step.title}” ${by < 0 ? "up" : "down"}`);
  };

  /** The step you get to with an arrow key. */
  const toward = (id: string, key: string) => {
    const at = every.findIndex((step) => step.id === id);
    if (!beside) {
      if (key === "ArrowLeft") return every.findLast((step) => all([step]).length > 1 && step.id !== id && all([step]).some((one) => one.id === id))?.id;
      if (key === "ArrowRight") return every[at]?.paths && all([every[at]])[1]?.id;
      return every[at + (key === "ArrowUp" ? -1 : 1)]?.id;
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      const along = (from: string): string | undefined => {
        for (const wire of plan.wires) {
          const [a, b] = key === "ArrowDown" ? [wire.from, wire.to] : [wire.to, wire.from];
          const next = a !== from ? undefined : every.some((step) => step.id === b) ? b : along(b);
          if (next) return next;
        }
      };
      return along(id);
    }
    const way = key === "ArrowLeft" ? -1 : 1;
    const far = (one: string) => Math.abs(spots[one].x - spots[id].x) + Math.abs(spots[one].y - spots[id].y) * 3;
    return every.filter((step) => (spots[step.id].x - spots[id].x) * way > 8).toSorted((a, b) => far(a.id) - far(b.id))[0]?.id;
  };
  const onKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const target = event.target as HTMLElement;
    // The menu hangs somewhere else, and a field has keys of its own.
    if (event.defaultPrevented || !event.currentTarget.contains(target) || target.matches("input")) return;
    const command = event.metaKey || event.ctrlKey;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (command) {
      if (locked || !["z", "y"].includes(key)) return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redo();
      else undo();
      focus.current = target.dataset.face ?? null;
      return;
    }
    const step = every.find(({ id }) => id === target.dataset.face);
    if (!step) return;
    if (key.startsWith("Arrow") && !event.altKey) face(toward(step.id, key))?.focus();
    else if (locked) return;
    else if (event.altKey && (key === "ArrowUp" || key === "ArrowDown")) move(step, key === "ArrowUp" ? -1 : 1);
    else if (key === "+") root.current?.querySelector<HTMLElement>(`[data-plus="${CSS.escape(step.id)}"]`)?.click();
    else if (key === "F2" || (key === "Enter" && picked === step.id)) setNaming({ key: step.id });
    else if (key === "Delete" || key === "Backspace") remove(step);
    else if (key === "Escape" && picked) pick(null);
    else return;
    event.preventDefault();
  };

  const grab = (event: React.PointerEvent, step: ThenWhatStep) => {
    // A finger scrolls the page, unless it is on the icon.
    if (event.button || locked || held || step.id === steps[0].id || (event.pointerType === "touch" && !(event.target as Element).closest("[data-grip]"))) return;
    const node = root.current!;
    const now = mover.current!;
    const { pointerId, clientX, clientY } = event;
    const box = node.getBoundingClientRect();
    const start = { x: clientX - box.left - spots[step.id].x, y: clientY - box.top - spots[step.id].y };
    const at = { x: clientX, y: clientY };
    const rest = take(steps, step.id);
    // Where it would end up in every place there is. It goes for the one closest to your hand.
    const options = places(rest, last, last.has(step.kind)).map((place) => {
      const next = put(rest, place, step);
      return { place, next, spot: draw(next, paper).spots[step.id] };
    });
    const from = String(locate(steps, step.id));
    let best = options.find(({ place }) => String(place) === from) ?? options[0];
    let going = false;

    const where = () => {
      const { left, top } = node.getBoundingClientRect();
      // Near the top or the bottom of the window, the page comes along.
      const pull = at.y < 56 ? at.y - 56 : at.y > innerHeight - 56 ? at.y - innerHeight + 56 : 0;
      if (pull) scrollBy(0, pull / 5);
      const hand = { x: Math.min(Math.max(at.x - left - start.x, -12), Math.max(plan.width, room) - spots[step.id].w + 12), y: at.y - top - start.y };
      const far = ({ spot }: (typeof options)[number]) => Math.hypot(spot.x - hand.x, spot.y - hand.y);
      const next = options.reduce((a, b) => (far(b) < far(a) ? b : a));
      if (next !== best) {
        best = next;
        setHeld({ id: step.id, steps: next.next });
      }
      return hand;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      Object.assign(at, { x: event.clientX, y: event.clientY });
      if (going || Math.hypot(at.x - clientX, at.y - clientY) < 5) return;
      going = true;
      setHeld({ id: step.id, steps });
      now.hold(step.id, where);
    };
    const end = (keep: boolean) => {
      stop.current?.();
      if (!going) return;
      // The click at the end of it should not pick anything.
      const swallow = (event: MouseEvent) => event.stopPropagation();
      addEventListener("click", swallow, true);
      setTimeout(() => removeEventListener("click", swallow, true), 0);
      now.drop();
      setHeld(null);
      if (!keep || String(best.place) === from) return;
      save(best.next, `Moved “${step.title}”`);
      setActive(step.id);
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      // A quick hand lets go before the next frame, so it looks once more.
      if (going && event.type === "pointerup") {
        Object.assign(at, { x: event.clientX, y: event.clientY });
        where();
      }
      end(event.type === "pointerup");
    };
    const onEscape = (event: KeyboardEvent) => event.key === "Escape" && end(false);
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onUp);
    addEventListener("keydown", onEscape);
    stop.current = () => {
      stop.current = null;
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      removeEventListener("keydown", onEscape);
    };
  };

  const at = (id: string): React.CSSProperties => ({ transform: `translate(${spots[id]?.x ?? 0}px, ${spots[id]?.y ?? 0}px)` });
  const opener = (place: Place) => ({
    type: "button" as const,
    "aria-haspopup": "menu" as const,
    "aria-expanded": Boolean(ask?.open && String(ask.place) === String(place)),
    onClick: (event: React.MouseEvent) => {
      chosen.current = false;
      setAsk({ place, from: event.currentTarget, open: true });
    },
  });
  /** A place on a wire where a step can go in. `id` is what it comes after. */
  const plus = (id: string, place: Place, label: string, near: string) =>
    !locked &&
    spots[`+${id}`] && (
      <span data-spot={`+${id}`} style={at(`+${id}`)} className="absolute top-0 left-0 z-1 flex size-0 items-center justify-center">
        <button
          data-plus={id}
          aria-label={label}
          tabIndex={tab === near ? 0 : -1}
          {...opener(place)}
          className="relative grid size-6 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground transition-[scale,color,background-color,border-color] outline-none before:absolute before:-inset-2 hover:scale-120 hover:border-foreground hover:bg-foreground hover:text-background focus-visible:ring-3 focus-visible:ring-ring/60 aria-expanded:scale-120 aria-expanded:border-foreground aria-expanded:bg-foreground aria-expanded:text-background"
        >
          <PlusIcon aria-hidden className="size-3.5" />
        </button>
      </span>
    );
  const field = (text: string, label: string, className: string) => (
    <input
      autoFocus
      aria-label={label}
      defaultValue={text}
      size={Math.max(8, text.length)}
      autoComplete="off"
      onFocus={(event) => event.currentTarget.select()}
      onBlur={(event) => rename(event.currentTarget.value, false)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || (event.key !== "Enter" && event.key !== "Escape")) return;
        event.preventDefault();
        rename(event.key === "Enter" ? event.currentTarget.value : "", true);
      }}
      className={cn("outline-none", className)}
    />
  );
  const card = (step: ThenWhatStep) => {
    const { id, title, paths } = step;
    const kind = kinds.find((one) => one.id === step.kind);
    const state = run?.[id];
    const quiet = running && !seen.has(id);
    const first = id === steps[0].id;
    return (
      <div data-spot={id} style={{ ...at(id), width: spots[id]?.w, height: TALL }} className={cn("group/step absolute top-0 left-0", held?.id === id ? "z-20" : "hover:z-2 focus-within:z-2")}>
        <div className={cn("relative size-full rounded-2xl border bg-card text-card-foreground transition-[box-shadow,border-color,rotate] duration-200", picked === id && "border-foreground", state === "running" && "border-foreground", held?.id === id && "rotate-1 shadow-xl motion-reduce:rotate-0")}>
          <button
            type="button"
            data-face={id}
            aria-pressed={picked === id}
            aria-describedby={locked ? undefined : help}
            tabIndex={tab === id ? 0 : -1}
            onFocus={() => setActive(id)}
            onPointerDown={(event) => grab(event, step)}
            onClick={() => pick(id)}
            onDoubleClick={() => !locked && setNaming({ key: id })}
            className="flex size-full items-center gap-3 rounded-2xl p-[9px] pr-3 text-left outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            <span data-grip={first || locked ? undefined : ""} style={{ "--tint": kind?.color ?? COLORS[kinds.indexOf(kind!) % COLORS.length] } as React.CSSProperties} className={cn("relative grid size-11 shrink-0 place-items-center rounded-md transition-colors duration-500", quiet ? "bg-secondary text-muted-foreground" : "bg-(--tint) text-[#1b1a17]", !first && !locked && "cursor-grab touch-none active:cursor-grabbing")}>
              {kind?.icon}
              {state !== undefined && (
                <span className={cn("absolute -right-1.5 -bottom-1.5 grid size-5 place-items-center rounded-full ring-2 ring-card", state === "failed" ? "bg-destructive text-white" : "bg-foreground text-background")}>
                  {state === "running" ? <LoaderIcon aria-hidden className="size-3.5 motion-safe:animate-spin" /> : state === "failed" ? <XmarkIcon aria-hidden className="size-3.5" /> : <CheckIcon aria-hidden className="size-3.5" />}
                </span>
              )}
            </span>
            <span className="min-w-0 grow">
              <span className={cn("block truncate leading-6 font-medium transition-colors duration-500", quiet && "text-muted-foreground")}>{title}</span>
              <span className="block truncate text-sm text-muted-foreground">{step.note ?? (title === kind?.name ? kind.line : kind?.name)}</span>
            </span>
            {state !== undefined && <span className="sr-only">, {typeof state === "number" ? "done" : state}</span>}
          </button>
          {naming?.key === id && field(title, `Name of “${title}”`, "absolute top-[9px] right-3 left-[65px] h-6 bg-card font-medium")}
          {!locked && held?.id !== id && (!first || paths) && (
            <span className={cn("pointer-events-none absolute -top-5 right-3 flex rounded-full border bg-popover p-px opacity-0 shadow-sm transition-opacity group-hover/step:pointer-events-auto group-hover/step:opacity-100 group-has-focus-visible/step:pointer-events-auto group-has-focus-visible/step:opacity-100", picked === id && "pointer-events-auto opacity-100", naming?.key === id && "invisible")}>
              {paths && (
                <Tool label={`Add a path to “${title}”`} reach={tab === id} onClick={() => widen(step)}>
                  <SplitIcon aria-hidden className="size-4 rotate-90" />
                </Tool>
              )}
              {!first && (
                <Tool label={`Take out “${title}”`} reach={tab === id} onClick={() => remove(step)}>
                  <TrashIcon aria-hidden className="size-4" />
                </Tool>
              )}
            </span>
          )}
        </div>
      </div>
    );
  };
  const list = (some: ThenWhatStep[], key = "") => (
    <ol>
      {some.map((step, n) => (
        <li key={step.id}>
          {card(step)}
          {step.paths?.map((path, k) => {
            const name = `${step.id}/${k}`;
            const label = `Name of the path “${path.name}”`;
            return (
              <div key={name} role="group" aria-label={path.name}>
                <span data-spot={name} style={at(name)} className={cn("absolute top-0 left-0 z-1 flex w-0", beside && "justify-center")}>
                  <span className={cn("group/name relative flex h-7 shrink-0 items-center rounded-full border bg-background text-sm font-medium transition-colors duration-500", running && (seen.has(name) ? "border-foreground" : "text-muted-foreground"))}>
                    {naming?.key === name ? (
                      field(path.name, label, "field-sizing-content h-full max-w-52 min-w-16 rounded-full bg-transparent px-3 text-base ring-3 ring-ring/60 sm:text-sm")
                    ) : locked ? (
                      <span className="max-w-52 truncate px-3">{path.name}</span>
                    ) : (
                      <button type="button" data-face={name} aria-label={`${path.name}, rename this path`} tabIndex={tab === step.id ? 0 : -1} onClick={() => setNaming({ key: name })} className="relative h-full max-w-52 truncate rounded-full px-3 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/60">
                        {path.name}
                      </button>
                    )}
                    {!locked && step.paths!.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Take out the path “${path.name}”`}
                        tabIndex={tab === step.id ? 0 : -1}
                        // Before the field lets go of the focus.
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={() => cut(step, k)}
                        className="pointer-events-none absolute left-full ml-1 grid size-6 place-items-center rounded-full border bg-popover text-muted-foreground opacity-0 transition-opacity outline-none group-focus-within/name:pointer-events-auto group-focus-within/name:opacity-100 group-hover/name:pointer-events-auto group-hover/name:opacity-100 before:absolute before:-inset-y-2 before:-right-2 before:-left-1 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60"
                      >
                        <XmarkIcon aria-hidden className="size-3.5" />
                      </button>
                    )}
                  </span>
                </span>
                {plus(name, [name, 0], `Add a step under “${path.name}”`, step.id)}
                {path.steps.length > 0 && list(path.steps, name)}
              </div>
            );
          })}
          {(key || n < some.length - 1) && plus(step.id, [key, n + 1], `Add a step after “${step.title}”`, step.id)}
        </li>
      ))}
    </ol>
  );

  return (
    <div
      ref={root}
      onKeyDown={onKey}
      onClick={(event) => {
        // Next to everything: nothing is picked.
        if (picked && !(event.target as Element).closest("[data-spot], button")) pick(null);
      }}
      className={cn("relative w-full", !beside || plan.width <= room ? "" : "w-0 min-w-full overflow-x-auto overflow-y-clip overscroll-x-contain [scrollbar-width:thin]", held && "cursor-grabbing select-none", !room && "opacity-0", className)}
      {...props}
    >
      <p id={help} hidden>
        Arrow keys go from step to step. Plus adds one after it, Delete takes it out, Enter or F2 renames it, Alt with an arrow key moves it.
      </p>
      <div style={{ width: beside && plan.width > room ? plan.width : undefined, height: plan.height }} className="relative">
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none" strokeWidth={2}>
          {["", "lit"].map((lit) =>
            plan.wires.map(({ id, from, to, how }) => {
              if (locked && to.startsWith("+")) return null;
              const on = seen.has(from) && seen.has(to);
              return (
                <path
                  key={`${lit}${id}`}
                  data-wire={id}
                  d={route(spots[from], spots[to], how)}
                  {...(lit
                    ? {
                        pathLength: 1,
                        strokeDasharray: "1 2",
                        strokeDashoffset: on ? 0 : 1,
                        className: cn("stroke-foreground transition-[stroke-dashoffset] ease-in-out motion-reduce:transition-none", on ? "duration-300" : "opacity-0 duration-0", on && /\/(\d+|join)$/.test(from) && "delay-250"),
                      }
                    : { className: "stroke-[color-mix(in_oklab,var(--foreground)_20%,var(--background))]" })}
                />
              );
            }),
          )}
        </svg>
        {list(steps)}
        {held && (
          <div aria-hidden data-spot="landing" style={{ ...at("landing"), width: spots.landing.w, height: TALL }} className="absolute top-0 left-0">
            <div className="size-full rounded-2xl border-2 border-dashed border-foreground/25" />
          </div>
        )}
        {spots.end && (
          <span data-spot="end" style={at("end")} className={cn("absolute top-0 left-0 flex w-0", beside && "justify-center")}>
            {locked ? (
              <span className={cn("-mt-px size-2.5 shrink-0 rounded-full transition-colors delay-300 duration-300", !beside && "ml-[27px]", seen.has("end") ? "bg-foreground" : "bg-[color-mix(in_oklab,var(--foreground)_20%,var(--background))]")} />
            ) : (
              <button data-plus={steps.at(-1)?.id ?? ""} {...opener(["", steps.length])} className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-foreground/35 bg-background pr-5 pl-4 font-medium whitespace-nowrap outline-none hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/60 aria-expanded:border-foreground">
                <PlusIcon aria-hidden className="size-4" />
                {question}
              </button>
            )}
          </span>
        )}
        <div ref={attic} aria-hidden inert />
        {!locked && past.length + future.length > 0 && (
          <span className="absolute right-0 bottom-0 flex">
            {[
              { label: "Undo", icon: <UndoIcon aria-hidden className="size-5" />, act: undo, off: !past.length },
              { label: "Redo", icon: <RedoIcon aria-hidden className="size-5" />, act: redo, off: !future.length },
            ].map(({ label, icon, act, off }) => (
              <button key={label} type="button" aria-label={label} aria-disabled={off} onClick={act} className="grid size-11 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/60 aria-disabled:text-muted-foreground/50 aria-disabled:hover:bg-transparent">
                {icon}
              </button>
            ))}
          </span>
        )}
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
      <Menu.Root open={Boolean(ask?.open)} onOpenChange={(open) => !open && setAsk((now) => now && { ...now, open: false })}>
        <Menu.Portal>
          <Menu.Positioner anchor={ask?.from} side="right" align="center" sideOffset={12} collisionPadding={12} className="z-50">
            <Menu.Popup
              finalFocus={() => (chosen.current ? false : (ask?.from as HTMLElement))}
              className="max-h-(--available-height) w-72 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-y-auto rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none"
            >
              <Menu.Group>
                <Menu.GroupLabel className="px-2.5 pt-1.5 pb-2 font-semibold">{question}</Menu.GroupLabel>
                {kinds.map((kind, n) =>
                  kind.hidden || (kind.last && ask && ask.place[1] < listOf(steps, ask.place[0]).length) ? null : (
                    <Menu.Item key={kind.id} onClick={() => add(kind)} className="flex min-h-11 cursor-default items-center gap-3 rounded-lg p-1.5 outline-none data-highlighted:bg-accent">
                      <span style={{ backgroundColor: kind.color ?? COLORS[n % COLORS.length] }} className="grid size-9 shrink-0 place-items-center rounded-sm text-[#1b1a17]">
                        {kind.icon}
                      </span>
                      <span className="min-w-0 leading-snug">
                        {kind.name}
                        {kind.line && <span className="block text-sm text-muted-foreground">{kind.line}</span>}
                      </span>
                    </Menu.Item>
                  ),
                )}
              </Menu.Group>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}

function Tool({ label, reach, onClick, children }: { label: string; reach: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} tabIndex={reach ? 0 : -1} onClick={onClick} className="relative grid size-7 place-items-center rounded-full text-muted-foreground outline-none before:absolute before:inset-x-0 before:-inset-y-2 hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60">
      {children}
    </button>
  );
}

const listOf = (steps: ThenWhatStep[], list: string) => {
  let found: ThenWhatStep[] = [];
  over(steps, (one, key) => {
    if (key === list) found = one;
    return one;
  });
  return found;
};
