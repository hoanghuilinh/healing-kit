"use client";

import * as React from "react";
import { CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SomeSlackTask {
  id: string;
  name: string;
  /** Who does it, or anything else that is short. */
  note?: string;
  /** The day it is meant to start, such as 2027-04-05. It starts later when something before it takes longer. */
  start: string;
  /** Days of work. */
  days: number;
  /** What has to be finished first. */
  after?: string[];
  /** Behind you, so it does not move any more. */
  done?: boolean;
}

export interface SomeSlackResult {
  /** The last day of work, such as 2027-04-21. */
  end: string;
  /** Days later than in the plan. Below zero is earlier. */
  later: number;
  /** Days left before the deadline. Below zero is too late. */
  spare?: number;
}

export interface SomeSlackProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The plan. What someone moves is kept on top of it. */
  tasks: SomeSlackTask[];
  /** The tasks with their new days, after each move. */
  onTasksChange?: (tasks: SomeSlackTask[], result: SomeSlackResult) => void;
  deadline?: { date: string; name: string };
  /** How the end is announced: "Done on Wednesday, April 21". */
  goal?: string;
  /** Your own words for how it is going. */
  summary?: (result: SomeSlackResult) => React.ReactNode;
  /** Whether work goes on at weekends. */
  weekends?: boolean;
  /** The day the line is on. The real one by default, null for none. */
  today?: string | null;
  color?: string;
  /** The least room for one day, in pixels. The chart scrolls when it does not fit. */
  day?: number;
  back?: string;
  /** What the dark bars and the springs stand for. */
  legend?: [string, string] | null;
  label?: string;
}

const DAY = 86_400_000;
const count = (iso: string) => Math.round(Date.parse(`${iso}T00:00Z`) / DAY);
const iso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
const say = (day: number, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(day * DAY);
const many = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

interface Job {
  id: string;
  /** In days of work from the left edge of the chart. While a hand is moving it, there are fractions. */
  wish: number;
  days: number;
  after: string[];
}
interface Place {
  start: number;
  end: number;
  /** How far it can slip before it bumps into something. */
  free: number;
  /** How far it can slip before the last day moves. */
  slack: number;
  /** What it bumps into first. */
  wall: number;
}

/** Everything as early as it may be: not before its own day, and not before what has to be finished first. */
function lay(jobs: Job[]) {
  const byId = new Map(jobs.map((job) => [job.id, job]));
  const start = new Map<string, number>();
  const early = (job: Job, way: string[] = []): number => {
    const known = start.get(job.id);
    if (known !== undefined) return known;
    // Two tasks that wait for each other would wait forever.
    const before = job.after.filter((id) => byId.has(id) && id !== job.id && !way.includes(id)).map((id) => byId.get(id)!);
    const at = Math.max(job.wish, ...before.map((one) => early(one, [...way, job.id]) + one.days));
    start.set(job.id, at);
    return at;
  };
  for (const job of jobs) early(job);
  const last = Math.max(0, ...jobs.map((job) => start.get(job.id)! + job.days));
  const late = new Map<string, number>();
  const until = (job: Job, way: string[] = []): number => {
    const known = late.get(job.id);
    if (known !== undefined) return known;
    const next = jobs.filter((one) => one.after.includes(job.id) && one.id !== job.id && !way.includes(one.id));
    const at = Math.min(last, ...next.map((one) => until(one, [...way, job.id]) - one.days));
    late.set(job.id, at);
    return at;
  };
  const places = new Map<string, Place>();
  for (const job of jobs) {
    const end = start.get(job.id)! + job.days;
    const next = jobs.filter((one) => one.after.includes(job.id)).map((one) => start.get(one.id)!);
    const wall = next.length ? Math.min(...next) : last;
    places.set(job.id, { start: start.get(job.id)!, end, wall, free: wall - end, slack: until(job) - end });
  }
  return { places, last };
}

/** A spring. It always has the same number of turns, so it gets tight when it is pushed together. */
function coil(from: number, length: number, y: number, turns: number) {
  if (length < 2) return "";
  const loop = Math.min(4, length / 5);
  const all = (turns + 0.5) * 2 * Math.PI;
  let path = `M${from.toFixed(1)} ${y}`;
  for (let i = 1; i <= turns * 14; i++) {
    const angle = (i / (turns * 14)) * all;
    path += `L${(from + loop + (length - 2 * loop) * (angle / all) - loop * Math.cos(angle)).toFixed(1)} ${(y - 6.5 * Math.sin(angle)).toFixed(1)}`;
  }
  return path;
}

/** More room, more turns. */
const turns = (days: number) => Math.max(3, Math.min(14, Math.round(days * 2)));

const noop = () => () => {};

/** A plan you can push around. Every spring is the room a task has: push it together, and only then the next one has to move. */
export function SomeSlack({ ref, tasks, onTasksChange, deadline, goal = "Done", summary, weekends = false, today, color = "#0f766e", day = 20, back = "Back to the plan", legend = ["No slack", "Some slack"], label = "Plan", className, style, ...props }: SomeSlackProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [moves, setMoves] = React.useState<Record<string, { start: string; days: number }>>({});
  const [pull, setPull] = React.useState<{ id: string; wish: number; days: number } | null>(null);
  const [active, setActive] = React.useState<string | null>(null);
  const real = React.useSyncExternalStore(
    noop,
    () => iso(Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / DAY)),
    () => null,
  );
  const line = today === undefined ? real : today;

  // The chart starts on a Monday. From there it is easy to go from days of work to days, and back.
  const monday = (at: number) => at - ((at + 3) % 7);
  const first = monday(tasks.length ? Math.min(...tasks.map((task) => count(task.start))) : count(line ?? "2027-01-04"));
  const toWork = (at: number) => (weekends ? Math.max(0, at) : Math.floor(Math.max(0, at) / 7) * 5 + Math.min(5, Math.max(0, at) % 7));
  const toDay = (work: number, end = false) => {
    if (weekends) return work;
    const week = Math.floor(work / 5 + 1e-9);
    const rest = Math.max(0, work - week * 5);
    // Friday evening and Monday morning are the same moment. Something ends on one, and starts on the other.
    return end && week && rest < 1e-6 ? week * 7 - 2 : week * 7 + rest;
  };
  const jobs = (list: SomeSlackTask[], held?: { id: string; wish: number; days: number } | null): Job[] =>
    list.map((task) => ({ id: task.id, after: task.after ?? [], wish: toWork(count(task.start) - first), days: task.days, ...(held?.id === task.id ? { wish: held.wish, days: held.days } : null) }));

  const now = tasks.map((task) => ({ ...task, ...moves[task.id] }));
  const plan = lay(jobs(tasks));
  const kept = lay(jobs(now));
  // The bars follow the hand. The words only know whole days.
  const exact = pull ? lay(jobs(now, pull)) : kept;
  const whole = pull ? lay(jobs(now, { ...pull, wish: Math.round(pull.wish), days: Math.max(1, Math.round(pull.days)) })) : kept;
  const due = deadline && count(deadline.date) + 1 - first;
  const weeks = Math.ceil((Math.max(due ?? 0, toDay(plan.last, true), toDay(kept.last, true)) + 2) / 7);
  const total = weeks * 7;

  const report = (one: typeof plan): SomeSlackResult => {
    const end = toDay(one.last, true);
    return { end: iso(first + end - 1), later: end - toDay(plan.last, true), ...(due !== undefined && { spare: due - end }) };
  };
  const result = report(whole);

  const commit = (id: string, wish: number, days: number) => {
    const task = tasks.find((one) => one.id === id)!;
    const spot = lay(jobs(now, { id, wish: Math.max(0, Math.round(wish)), days: Math.max(1, Math.round(days)) }));
    const next = { start: iso(first + toDay(spot.places.get(id)!.start)), days: Math.max(1, Math.round(days)) };
    const same = next.start === iso(first + toDay(plan.places.get(id)!.start)) && next.days === task.days;
    const rest = Object.fromEntries(Object.entries(moves).filter(([one]) => one !== id));
    const all = same ? rest : { ...rest, [id]: next };
    setMoves(all);
    const list = tasks.map((one) => ({ ...one, ...all[one.id] }));
    onTasksChange?.(list, report(lay(jobs(list))));
  };

  // Where everything is drawn right now, on its way to where it should be. Bars, springs and lines move as one.
  const shown = React.useRef(new Map<string, [number, number]>());
  const clock = React.useRef(0);
  const aim = [...exact.places].map(([id, spot]) => `${id} ${toDay(spot.start).toFixed(3)} ${toDay(spot.end, true).toFixed(3)}`).join();
  const draw = React.useEffectEvent((node: HTMLElement, at: number) => {
    const sheet = node.querySelector<HTMLElement>("[data-sheet]")!;
    const box = sheet.getBoundingClientRect();
    const unit = box.width / total;
    const middle = new Map<string, number>();
    for (const bar of sheet.querySelectorAll<HTMLElement>("[data-bar]")) {
      const { top, height } = bar.getBoundingClientRect();
      middle.set(bar.dataset.bar!, top + height / 2 - box.top);
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const part = still || !shown.current.size ? 1 : 1 - Math.exp(-Math.min(40, at - clock.current) / (pull ? 22 : 75));
    clock.current = at;
    let busy = false;
    const ease = (id: string, from: number, to: number) => {
      const was = shown.current.get(id) ?? [from, to];
      const next: [number, number] = [was[0] + (from - was[0]) * part, was[1] + (to - was[1]) * part];
      if (Math.abs(next[0] - from) + Math.abs(next[1] - to) < 0.004) [next[0], next[1]] = [from, to];
      else busy = true;
      shown.current.set(id, next);
      return next;
    };
    for (const [id, spot] of exact.places) ease(id, toDay(spot.start), toDay(spot.end, true));
    const [, end] = ease(" end", 0, toDay(exact.last, true));
    const place = (one: HTMLElement | null, id: string | undefined) => {
      const spot = shown.current.get(id ?? "");
      if (!one || !spot) return;
      one.style.setProperty("--from", spot[0].toFixed(4));
      one.style.setProperty("--to", spot[1].toFixed(4));
    };
    for (const bar of sheet.querySelectorAll<HTMLElement>("[data-bar]")) place(bar, bar.dataset.bar);
    place(sheet.querySelector("[data-dates]"), active ?? undefined);
    place(sheet.querySelector("[data-finish]"), " end");

    /** What a task bumps into, as it is drawn now. */
    const wall = (id: string) => {
      const next = tasks.filter((one) => one.after?.includes(id)).map((one) => shown.current.get(one.id)![0]);
      return next.length ? Math.min(...next) : end;
    };
    /** Where the spring of a task stops, and the line to the next one begins. */
    const rest = new Map<string, number>();
    for (const path of sheet.querySelectorAll<SVGPathElement>("[data-coil]")) {
      const id = path.dataset.coil!;
      const own = shown.current.get(id);
      const [from, to] = own ? [own[1], wall(id)] : [end, due!];
      const y = middle.get(id)!;
      // As long as the days of work it can give. A weekend gives nothing, there it is only a rod.
      const long = Math.max(0, own ? Math.min(to - from, toWork(to) - toWork(from)) : to - from) * unit;
      rest.set(id, from * unit + long);
      path.setAttribute("d", coil(from * unit, long, y, Number(path.dataset.turns)));
    }
    for (const path of sheet.querySelectorAll<SVGPathElement>("[data-link]")) {
      const [a, b] = path.dataset.link!.split(" ");
      const [from, to] = [rest.get(a) ?? shown.current.get(a)![1] * unit, (b ? shown.current.get(b)![0] : end) * unit];
      const [y, down] = [middle.get(a)!, middle.get(b)! - middle.get(a)!];
      const turn = Math.max(0, Math.min(6, to - from));
      path.setAttribute("d", `M${from.toFixed(1)} ${y}${b ? `H${(to - turn).toFixed(1)}q${turn.toFixed(1)} 0 ${turn.toFixed(1)} ${(turn * Math.sign(down)).toFixed(1)}V${y + down}` : `H${to.toFixed(1)}`}`);
    }
    return busy;
  });
  React.useEffect(() => {
    const node = root.current!;
    let run = 0;
    const loop = (at: number) => {
      if (draw(node, at)) run = requestAnimationFrame(loop);
    };
    run = requestAnimationFrame(loop);
    const watch = new ResizeObserver(() => {
      cancelAnimationFrame(run);
      run = requestAnimationFrame(loop);
    });
    watch.observe(node);
    return () => {
      cancelAnimationFrame(run);
      watch.disconnect();
    };
  }, [aim, active, total]);

  const hand = React.useRef<{ id: number; task: string; end: boolean; off: number; start: number; days: number; x: number; going: boolean; gone?: boolean }>(null);
  const follow = (sheet: HTMLElement) => {
    const it = hand.current!;
    const box = sheet.getBoundingClientRect();
    const at = toWork(Math.min(total, (it.x - box.left - it.off) / (box.width / total)));
    setPull(it.end ? { id: it.task, wish: it.start, days: Math.max(0.6, at - it.start) } : { id: it.task, wish: at, days: it.days });
  };
  const move = (event: React.PointerEvent<HTMLElement>) => {
    const it = hand.current;
    if (!it || it.gone || it.id !== event.pointerId) return;
    if (!it.going && Math.abs(event.clientX - it.x) < 4) return;
    it.going = true;
    it.x = event.clientX;
    follow(event.currentTarget.closest<HTMLElement>("[data-sheet]")!);
  };
  const drop = (event: React.PointerEvent, keep: boolean) => {
    const it = hand.current;
    if (!it || it.id !== event.pointerId) return;
    hand.current = null;
    setPull(null);
    if (keep && pull && !it.gone) commit(pull.id, pull.wish, pull.days);
  };
  // At the edge of what fits, the rest comes along by itself.
  const creep = React.useEffectEvent((view: HTMLElement, time: number) => {
    const it = hand.current;
    if (!it || it.gone) return;
    const { left, right } = view.getBoundingClientRect();
    const before = view.scrollLeft;
    view.scrollLeft += (Math.max(0, it.x - right + 36) - Math.max(0, left + 36 - it.x)) * 0.008 * time;
    if (view.scrollLeft !== before) follow(view.querySelector<HTMLElement>("[data-sheet]")!);
  });
  const stop = React.useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || !hand.current?.going) return;
    event.stopPropagation();
    hand.current.gone = true;
    setPull(null);
  });
  const holding = pull !== null;
  React.useEffect(() => {
    const view = root.current!.querySelector<HTMLElement>("[data-view]")!;
    if (!holding) return;
    let [run, before] = [0, performance.now()];
    const loop = (at: number) => {
      creep(view, Math.min(50, at - before));
      before = at;
      run = requestAnimationFrame(loop);
    };
    run = requestAnimationFrame(loop);
    const key = (event: KeyboardEvent) => stop(event);
    window.addEventListener("keydown", key, true);
    return () => {
      cancelAnimationFrame(run);
      window.removeEventListener("keydown", key, true);
    };
  }, [holding]);
  // A long plan opens at today, not at its first day.
  const enter = React.useEffectEvent((view: HTMLElement) => (view.scrollLeft = line ? ((count(line) - first) / total) * view.scrollWidth - view.clientWidth / 2 : 0));
  React.useEffect(() => {
    enter(root.current!.querySelector<HTMLElement>("[data-view]")!);
  }, [line]);

  /** Nobody can slip here without moving the last day. */
  const tight = (id: string) => (whole.places.get(id)?.slack ?? 1) < 0.01 && !now.find((task) => task.id === id)!.done;
  // Nothing waits for these, so they only bump into the end of it all.
  const loose = now.filter((task) => !task.done && whole.places.get(task.id)!.end < whole.last && !now.some((one) => one.after?.includes(task.id)));
  const links = [...now.flatMap((task) => (task.after ?? []).filter((one) => whole.places.has(one)).map((one) => [one, task.id])), ...loose.map((task) => [task.id, ""])]
    .map(([a, b]) => ({ a, b, tight: tight(a) && tight(b) }))
    // Where lines share a way, the one that matters lies on top.
    .sort((one, two) => Number(one.tight) - Number(two.tight));
  const lit = active ? whole.places.get(active) : undefined;
  const dates = lit && [first + toDay(lit.start), first + toDay(lit.end, true) - 1];
  const across = { left: "calc(var(--from) * var(--day))", width: "calc((var(--to) - var(--from)) * var(--day))" };
  const id = React.useId();
  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={cn("@container text-sm text-foreground", className)}
      style={{ "--tint": color, ...style } as React.CSSProperties}
      {...props}
    >
      <div className="mb-5 min-h-18 @2xl:min-h-13">
        {summary ? (
          <div aria-live="polite">{summary(result)}</div>
        ) : (
          <p aria-live="polite" className="text-xl font-semibold tracking-tight text-balance">
            {goal} on {say(count(result.end), { weekday: "long", month: "long", day: "numeric" })}
          </p>
        )}
        <div className="mt-1 flex flex-wrap gap-x-3">
          {!summary && (
            <p aria-live="polite" className="text-muted-foreground">
              {result.later ? `${many(Math.abs(result.later))} ${result.later > 0 ? "later" : "earlier"} than planned` : "As planned"}
              {deadline && result.spare !== undefined && (
                <>
                  {", "}
                  <span className={cn(result.spare < 0 && "font-medium text-destructive")}>{result.spare ? `${many(Math.abs(result.spare))} ${result.spare > 0 ? "before" : "after"} ${deadline.name}` : `on the day of ${deadline.name}`}</span>
                </>
              )}
            </p>
          )}
          {Object.keys(moves).length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMoves({});
                onTasksChange?.(tasks, report(plan));
              }}
              className="rounded-sm font-medium underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {back}
            </button>
          )}
        </div>
      </div>

      <p id={`${id}how`} hidden>
        Arrow keys move it a day. Hold Shift to change how long it takes.
      </p>
      <div className="relative [--head:2.25rem] [--names:0px] [--row:3.75rem] @2xl:[--names:14rem] @2xl:[--row:2.75rem]">
        <div aria-hidden className="pointer-events-none absolute top-(--head) left-0 z-10 w-full @2xl:w-(--names)">
          {[...now, ...(deadline ? [{ id: "", name: deadline.name, note: say(count(deadline.date), { month: "short", day: "numeric" }), done: false }] : [])].map((task) => (
            <div key={task.id} className="flex h-(--row) items-start gap-1.5 @2xl:items-center @2xl:pr-4">
              {/* On a phone the name lies over the lines of the chart, so it brings its own paper. */}
              <span className="truncate rounded-r-sm bg-background pr-1 first-letter:uppercase @2xl:bg-transparent">{task.name}</span>
              {task.note && <span className="min-w-0 shrink-[99] truncate rounded-sm bg-background pr-1 text-muted-foreground @2xl:ml-auto @2xl:bg-transparent @2xl:pr-0">{task.note}</span>}
            </div>
          ))}
        </div>
        <div data-view className="ml-(--names) overflow-x-auto overflow-y-hidden">
          <div data-sheet className="relative overflow-x-clip pb-6" style={{ "--day": `max(${day}px, (100cqw - var(--names)) / ${total})`, width: `calc(var(--day) * ${total})` } as React.CSSProperties}>
            {/* A line for every week, and a shade for the days without work. */}
            <div
              aria-hidden
              className="absolute inset-x-0 top-(--head) bottom-6"
              style={{
                backgroundImage: `linear-gradient(90deg, var(--border) 1px, transparent 0)${weekends ? "" : ", linear-gradient(90deg, transparent calc(var(--day) * 5), color-mix(in oklab, var(--muted) 70%, transparent) 0)"}`,
                backgroundSize: "calc(var(--day) * 7) 100%",
              }}
            />
            <div aria-hidden className="relative h-(--head) text-xs text-muted-foreground">
              {Array.from({ length: weeks }, (_, week) => {
                const at = first + week * 7;
                const month = !week || say(at, { month: "short" }) !== say(at - 7, { month: "short" });
                return (
                  <span key={week} className="absolute top-2 whitespace-nowrap" style={{ left: `calc(var(--day) * ${week * 7})` }}>
                    {say(at, month ? { month: "short", day: "numeric" } : { day: "numeric" })}
                  </span>
                );
              })}
              <span data-dates className={cn("absolute top-1 z-10 flex h-6 min-w-max items-center justify-between gap-2 rounded-md bg-foreground px-1.5 font-medium whitespace-nowrap text-background transition-opacity duration-150", !dates && "opacity-0")} style={across}>
                {lit && dates && (
                  <>
                    <span>{say(dates[0], { month: "short", day: "numeric" })}</span>
                    {dates[1] > dates[0] && <span>{say(dates[1], { month: "short", day: "numeric" })}</span>}
                    <span className="absolute left-full bg-linear-to-r from-background from-75% to-transparent pr-8 pl-2 leading-6 text-foreground">{Math.round(lit.slack) ? `${many(Math.round(lit.slack))} of slack` : "no slack"}</span>
                  </>
                )}
              </span>
            </div>
            <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {links.map(({ a, b, tight }) => (
                <path key={`${a} ${b}`} data-link={`${a} ${b}`} className={cn("transition-[stroke] duration-300", tight ? "stroke-(--tint)" : "stroke-[color-mix(in_oklab,var(--foreground)_30%,var(--background))]")} strokeWidth={1.5} />
              ))}
              {now.map((task) => !task.done && <path key={task.id} data-coil={task.id} data-turns={turns(plan.places.get(task.id)!.free)} className="stroke-(--tint)" strokeWidth={1.5} />)}
              {due !== undefined && <path data-coil="" data-turns={turns(due - toDay(plan.last, true))} className="stroke-foreground/45" strokeWidth={1.5} />}
            </svg>
            {now.map((task) => {
              const spot = whole.places.get(task.id)!;
              const was = plan.places.get(task.id)!;
              const [from, to] = [toDay(was.start), toDay(was.end, true)];
              const [start, end] = [toDay(spot.start), toDay(spot.end, true)];
              const moved = start !== from || end !== to;
              const held = pull?.id === task.id;
              const long = Math.round(spot.end - spot.start);
              return (
                <div key={task.id} className="relative h-(--row)">
                  {/* Where it was in the plan. */}
                  <span aria-hidden className={cn("absolute top-[3.5rem] h-0.75 rounded-full bg-foreground/25 transition-opacity duration-300 @2xl:top-[2.375rem]", !moved && "opacity-0")} style={{ ...across, "--from": from, "--to": to } as React.CSSProperties} />
                  <div
                    data-bar={task.id}
                    data-held={held || undefined}
                    onPointerEnter={(event) => event.pointerType === "mouse" && !hand.current && setActive(task.id)}
                    onPointerLeave={() => !hand.current && setActive((one) => (one === task.id ? null : one))}
                    onPointerDown={(event) => {
                      setActive(task.id);
                      if (task.done || event.button || hand.current) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      event.currentTarget.querySelector("input")!.focus();
                      if (event.pointerType === "mouse") event.preventDefault();
                      const box = event.currentTarget.getBoundingClientRect();
                      const side = Boolean((event.target as Element).closest("[data-end]"));
                      hand.current = { id: event.pointerId, task: task.id, end: side, off: event.clientX - (side ? box.right : box.left), start: spot.start, days: long, x: event.clientX, going: false };
                    }}
                    onPointerMove={move}
                    onPointerUp={(event) => drop(event, true)}
                    onPointerCancel={(event) => drop(event, false)}
                    className={cn(
                      "group/bar absolute top-[1.625rem] h-7 touch-pan-y rounded-lg border-x border-transparent bg-clip-padding transition-[background-color,color,box-shadow] duration-300 select-none has-focus-visible:ring-3 has-focus-visible:ring-ring/60 @2xl:top-2",
                      task.done ? "bg-muted text-foreground/70" : tight(task.id) ? "bg-(--tint) text-white" : "bg-[color-mix(in_oklab,var(--tint)_22%,var(--background))] dark:bg-[color-mix(in_oklab,var(--tint)_38%,var(--background))]",
                      !task.done && (held ? "z-10 cursor-grabbing shadow-lg" : "cursor-grab"),
                    )}
                    style={{ ...across, "--from": from, "--to": to } as React.CSSProperties}
                  >
                    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
                      {/* Nobody is there at the weekend, and everything past the deadline is too late. */}
                      {!weekends && (
                        <span
                          className="absolute inset-0"
                          style={{ backgroundImage: "linear-gradient(90deg, transparent calc(var(--day) * 5), rgb(0 0 0 / 0.14) 0)", backgroundSize: "calc(var(--day) * 7) 100%", backgroundPositionX: "calc(var(--from) * var(--day) * -1)" }}
                        />
                      )}
                      {due !== undefined && <span className="absolute inset-y-0 right-0 bg-destructive dark:bg-[color-mix(in_oklab,var(--destructive)_70%,black)]" style={{ left: `calc((${due} - var(--from)) * var(--day))` }} />}
                    </span>
                    <span className="@container pointer-events-none absolute inset-0 text-xs font-medium whitespace-nowrap">
                      <span className="flex h-full items-center gap-1 px-2">
                        {task.done && <CheckIcon size={14} className="shrink-0" />}
                        <span className={cn("hidden", task.done ? "@min-[4.5rem]:inline" : "@min-[3.5rem]:inline")}>{many(long)}</span>
                      </span>
                    </span>
                    {!task.done && (
                      <>
                        <span data-end className="absolute inset-y-0 -right-1 w-3.5 cursor-ew-resize touch-pan-y after:absolute after:inset-y-1.75 after:right-2 after:w-0.75 after:rounded-full after:bg-current after:opacity-0 after:transition-opacity group-hover/bar:after:opacity-60" />
                        <input
                          type="range"
                          min={0}
                          max={toWork(total)}
                          value={Math.round(spot.start)}
                          aria-label={task.name}
                          aria-valuetext={`${say(first + start, { month: "long", day: "numeric" })}, ${many(long)}, ${spot.slack ? `${many(Math.round(spot.slack))} of slack` : "no slack"}`}
                          aria-describedby={`${id}how`}
                          onChange={(event) => commit(task.id, Number(event.target.value), long)}
                          onFocus={() => setActive(task.id)}
                          onBlur={() => setActive((one) => (one === task.id ? null : one))}
                          onKeyDown={(event) => {
                            const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
                            if (!by || !event.shiftKey) return;
                            event.preventDefault();
                            commit(task.id, spot.start, long + by);
                          }}
                          className="pointer-events-none absolute inset-0 size-full opacity-0"
                        />
                        <input type="range" tabIndex={-1} min={1} max={Math.max(30, long)} value={long} aria-label={`${task.name}, days of work`} aria-valuetext={many(long)} onChange={(event) => commit(task.id, spot.start, Number(event.target.value))} className="sr-only" />
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {loose.length > 0 && <div data-finish aria-hidden className="pointer-events-none absolute top-(--head) bottom-6 border-l border-dashed border-foreground/40" style={{ left: "calc(var(--to) * var(--day))", "--to": toDay(plan.last, true) } as React.CSSProperties} />}
            {deadline && (
              <div aria-hidden className="relative h-(--row)">
                <span data-bar="" className="absolute top-[1.625rem] h-7 w-0 @2xl:top-2" />
                <span className={cn("absolute top-[1.375rem] bottom-1 w-0.75 -translate-x-1/2 rounded-full transition-colors duration-300 @2xl:top-1", (result.spare ?? 0) < 0 ? "bg-destructive" : "bg-foreground")} style={{ left: `calc(${due} * var(--day))` }} />
              </div>
            )}
            {line && count(line) >= first && count(line) < first + total && (
              <div aria-hidden className="pointer-events-none absolute top-(--head) bottom-0 w-px bg-foreground/80" style={{ left: `calc(${count(line) - first} * var(--day))` }}>
                <span className="absolute bottom-0 left-0 rounded-r-md bg-foreground px-1.5 py-0.5 text-xs font-medium text-background">Today</span>
              </div>
            )}
          </div>
        </div>
      </div>
      {legend && (
        <div aria-hidden className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-3 w-5 rounded-sm bg-(--tint)" />
            {legend[0]}
          </span>
          <span className="flex items-center gap-2">
            <svg width={44} height={16} fill="none" strokeLinecap="round" strokeWidth={1.5} className="stroke-(--tint)">
              <rect y={2} width={16} height={12} rx={4} className="fill-[color-mix(in_oklab,var(--tint)_22%,var(--background))] stroke-none dark:fill-[color-mix(in_oklab,var(--tint)_38%,var(--background))]" />
              <path d={coil(17, 26, 8, 4)} />
            </svg>
            {legend[1]}
          </span>
        </div>
      )}
    </div>
  );
}
