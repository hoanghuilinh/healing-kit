"use client";

import * as React from "react";
import { DotsIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ShortWorkAction {
  name: string;
  icon: React.ReactNode;
  /** What it says once it has happened, for example "Archived". */
  done?: string;
  /** Goes behind white text, so not too light. */
  color: string;
  /** The row stays, for things like marking it as read. */
  keep?: boolean;
}

export interface ShortWorkProps extends React.ComponentProps<"li"> {
  /** What the row is about, in a few words. */
  name: string;
  /** What pulling to the right does. The first is the closest, the next ones are further away. */
  right?: ShortWorkAction[];
  /** What pulling to the left does. */
  left?: ShortWorkAction[];
  /** How far to pull for the first one. */
  reach?: number;
  /** Seconds in which it can be undone. */
  stay?: number;
  /** Moves a little the first time it comes into view, to show that it can be pulled. */
  hint?: boolean;
  /** Called right away, and again with null when it is undone. */
  onAct?: (action: ShortWorkAction | null) => void;
  /** Called when there is no way back any more. This is the moment to take the row out of the list. */
  onSettled?: (action: ShortWorkAction) => void;
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Folds away what it holds, and makes room again. */
function Fold({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div inert={!open} className={cn("grid bg-inherit transition-[grid-template-rows] duration-250 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
      <div className="min-h-0 overflow-clip bg-inherit">{children}</div>
    </div>
  );
}

/** A row in a list that you pull to the side. How far you pull says what happens. */
export function ShortWork({ name, right = [], left = [], reach = 64, stay = 5, hint = false, onAct, onSettled, className, children, ...props }: ShortWorkProps) {
  const field = React.useRef<HTMLDivElement>(null);
  const undo = React.useRef<HTMLButtonElement>(null);
  const tools = React.useRef<HTMLDivElement>(null);
  /** The trail is where the hand was in the last tenth of a second, to tell a flick from a slow pull. */
  const hand = React.useRef<{ id: number; from: [number, number]; at: number; trail: [when: number, x: number][]; on: boolean } | null>(null);
  const [side, setSide] = React.useState<1 | -1>(1);
  const [step, setStep] = React.useState(-1);
  const [tray, setTray] = React.useState(false);
  const [phase, setPhase] = React.useState<"row" | "said" | "gone">("row");
  const [action, setAction] = React.useState<ShortWorkAction>();
  const [held, setHeld] = React.useState(false);
  const rest = React.useRef(0);
  const focus = React.useRef(false);
  const waiting = React.useRef<ShortWorkAction | null>(null);
  const all = [...right, ...left];
  const there = side > 0 ? right : left;

  /** Puts the row somewhere. By hand it is there at once, otherwise it takes a moment. */
  const slide = (x: number, by: "hand" | "itself" = "itself") => {
    if (!field.current) return;
    field.current.dataset.by = by;
    field.current.style.setProperty("--short-work", `${x.toFixed(1)}px`);
  };
  const room = (list: ShortWorkAction[]) => Math.min(96, ((field.current?.offsetWidth ?? 320) * 0.82 - reach) / Math.max(1, list.length));

  const act = (chosen: ShortWorkAction, by: "hand" | "button") => {
    setTray(false);
    onAct?.(chosen);
    if (chosen.keep) {
      slide(0);
      setStep(-1);
      return;
    }
    waiting.current = chosen;
    rest.current = stay * 1000;
    focus.current = by === "button";
    setAction(chosen);
    if (by === "button" || calm()) return setPhase("said");
    // The rest of the way it goes by itself.
    slide(side * (field.current?.offsetWidth ?? 0));
    setTimeout(() => setPhase("said"), 160);
  };
  const back = () => {
    waiting.current = null;
    focus.current = true;
    setHeld(false);
    setStep(-1);
    setPhase("row");
    slide(0);
    onAct?.(null);
  };
  const settle = React.useEffectEvent(() => {
    const last = waiting.current;
    waiting.current = null;
    if (last) onSettled?.(last);
  });

  React.useEffect(() => {
    if (phase === "gone") {
      const wait = setTimeout(settle, calm() ? 0 : 250);
      return () => clearTimeout(wait);
    }
    if (focus.current) (phase === "said" ? undo.current : tools.current?.querySelector("button"))?.focus();
    focus.current = false;
  }, [phase]);
  React.useEffect(() => {
    if (phase !== "said" || held) return;
    const from = performance.now();
    const wait = setTimeout(() => setPhase("gone"), rest.current);
    return () => {
      clearTimeout(wait);
      rest.current -= performance.now() - from;
    };
  }, [phase, held]);
  // Whoever leaves the page has decided.
  React.useEffect(() => {
    const leave = () => settle();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);

  const peek = React.useEffectEvent(() => {
    if (calm() || !all.length) return;
    const way = left.length ? -1 : 1;
    setSide(way);
    slide(way * 52);
    return setTimeout(() => !hand.current && slide(0), 520);
  });
  React.useEffect(() => {
    if (!hint || !field.current) return;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      wait = setTimeout(() => (wait = peek()), 700);
    }, { threshold: 1 });
    seen.observe(field.current);
    return () => {
      seen.disconnect();
      clearTimeout(wait);
    };
  }, [hint]);

  const move = (event: React.PointerEvent) => {
    const now = hand.current;
    if (!now || event.pointerId !== now.id) return;
    const [dx, dy] = [event.clientX - now.from[0], event.clientY - now.from[1]];
    if (!now.on) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) hand.current = null;
      if (Math.abs(dx) < 8 || Math.abs(dy) >= Math.abs(dx)) return;
      now.on = true;
      now.from[0] += Math.sign(dx) * 8;
      now.trail = [[event.timeStamp, 0]];
      event.currentTarget.setPointerCapture(event.pointerId);
      setTray(false);
      return;
    }
    const way = dx < 0 ? -1 : 1;
    const list = way > 0 ? right : left;
    const gap = room(list);
    const [far, most] = [Math.abs(dx), reach + gap * list.length];
    const x = list.length ? Math.min(far, most) + Math.max(0, far - most) * 0.25 : 60 * (1 - Math.exp(-far / 240));
    now.at = dx;
    now.trail = [...now.trail.filter(([when]) => event.timeStamp - when < 100), [event.timeStamp, dx]];
    slide(way * x, "hand");

    // It takes a little more to go back a step than to get there, so that it does not flicker.
    const get = (slack: number) => Math.min(list.length - 1, Math.floor((x + slack - reach) / gap));
    const next = way === side && get(0) < step ? Math.min(step, get(10)) : get(0);
    if (way !== side) setSide(way);
    if (next === step && way === side) return;
    setStep(Math.max(-1, next));
    if (next >= 0 && event.pointerType === "touch") navigator.vibrate?.(8);
  };
  const up = (event: React.PointerEvent) => {
    const now = hand.current;
    if (!now || event.pointerId !== now.id) return;
    // The click that comes after a pull is not a click.
    setTimeout(() => (hand.current = null), 0);
    if (!now.on) return;
    now.id = NaN;
    // A flick is enough for the first one, if it would have come that far by itself.
    const [when, from] = now.trail[0];
    const speed = ((now.at - from) * side) / Math.max(16, event.timeStamp - when);
    const flick = speed > 0.3 && now.at * side + speed * 120 > reach ? 0 : -1;
    const chosen = event.type === "pointerup" ? there[step >= 0 ? step : flick] : undefined;
    if (chosen) return act(chosen, "hand");
    slide(0);
    setStep(-1);
  };

  return (
    <li className={cn("group/row relative overflow-hidden bg-background", className)} {...props}>
      {/* One number moves everything, so nothing can get out of step. */}
      <style href="short-work" precedence="default">{`@property --short-work{syntax:"<length>";inherits:true;initial-value:0px}@keyframes short-work{to{scale:0 1}}`}</style>
      <Fold open={phase === "row"}>
        <div ref={field} className="relative isolate bg-inherit [transition:--short-work_320ms_cubic-bezier(0.2,0.9,0.25,1)] data-[by=hand]:transition-none motion-reduce:transition-none">
          {!tray && (
            <div
              aria-hidden
              className={cn("absolute inset-y-0 flex items-center overflow-hidden bg-muted text-foreground/70", side > 0 ? "left-0 w-[max(0px,var(--short-work))] justify-end" : "right-0 w-[max(0px,var(--short-work)*-1)] justify-start")}
              style={{ "--at": side > 0 ? "calc(100% - 28px)" : "28px" } as React.CSSProperties}
            >
              {/* Each color grows out of the icon and covers the one before. */}
              {there.map(({ color }, i) => (
                <span key={i} className={cn("absolute inset-0 transition-[clip-path] ease-out motion-reduce:transition-none", i <= step ? "duration-300 [clip-path:circle(420px_at_var(--at)_50%)]" : "duration-150 [clip-path:circle(0px_at_var(--at)_50%)]")} style={{ background: color }} />
              ))}
              <span className={cn("relative grid shrink-0 px-4 transition-colors", step >= 0 && "text-white")}>
                {there.map(({ name: label, icon }, i) => {
                  const now = Math.max(0, step);
                  return (
                    <span
                      key={label}
                      className={cn(
                        "col-start-1 row-start-1 flex items-center gap-2.5 text-sm font-medium whitespace-nowrap transition-[opacity,translate] duration-200 motion-reduce:transition-none [&_svg]:size-6 [&_svg]:shrink-0 [&_svg]:transition-[scale] [&_svg]:duration-300 [&_svg]:ease-[cubic-bezier(0.3,2.4,0.5,1)]",
                        side > 0 ? "flex-row-reverse justify-self-end" : "justify-self-start",
                        i !== now && "opacity-0",
                        i < now && "-translate-y-3",
                        i > now && "translate-y-3",
                        step < 0 && "[&_svg]:scale-75",
                      )}
                    >
                      {icon}
                      {label}
                    </span>
                  );
                })}
              </span>
            </div>
          )}
          <div
            className="relative touch-pan-y bg-inherit select-none"
            style={{ translate: "var(--short-work)" }}
            onPointerDown={(event) => {
              if (event.button || !event.isPrimary || (event.target as Element).closest("[data-tools]")) return;
              hand.current = { id: event.pointerId, from: [event.clientX, event.clientY], at: 0, trail: [], on: false };
            }}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onDragStart={(event) => event.preventDefault()}
            onClickCapture={(event) => {
              if ((event.target as Element).closest("[data-tools]")) return;
              if (tray) {
                setTray(false);
                slide(0);
              } else if (!hand.current?.on) return;
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <div className="pointer-coarse:pr-10">{children}</div>
            {/* The same things to click, for a mouse and for the keyboard. */}
            <div
              ref={tools}
              data-tools=""
              className="absolute inset-y-0 right-0 flex items-center gap-0.5 bg-inherit pr-3 pl-2 opacity-0 transition-opacity group-hover/row:opacity-100 group-has-focus-visible/row:opacity-100 in-data-[by=hand]:opacity-0! pointer-coarse:hidden"
            >
              {all.map((one) => (
                <button
                  key={one.name}
                  type="button"
                  title={one.name}
                  aria-label={`${one.name}: ${name}`}
                  className="grid size-9 cursor-pointer place-items-center rounded-lg text-foreground/70 transition-colors outline-none hover:bg-(--mine) hover:text-white focus-visible:bg-(--mine) focus-visible:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&_svg]:size-[18px]"
                  style={{ "--mine": one.color } as React.CSSProperties}
                  onClick={() => act(one, "button")}
                >
                  {one.icon}
                </button>
              ))}
            </div>
            {/* And for fingers that do not know yet that it can be pulled. */}
            {all.length > 0 && (
              <button
                type="button"
                data-tools=""
                aria-label={`Actions for ${name}`}
                aria-expanded={tray}
                className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center text-foreground/60 outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring pointer-fine:hidden"
                onClick={() => {
                  setTray(!tray);
                  slide(tray ? 0 : -Math.min(all.length * 80, (field.current?.offsetWidth ?? 0) * 0.85));
                }}
              >
                <DotsIcon aria-hidden className="size-5" />
              </button>
            )}
          </div>
          <div inert={!tray} className={cn("absolute inset-y-0 right-0 -z-1 flex w-[max(0px,var(--short-work)*-1)] overflow-hidden", !tray && "invisible")}>
            {all.map((one) => (
              <button
                key={one.name}
                type="button"
                aria-label={`${one.name}: ${name}`}
                className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-xs font-medium whitespace-nowrap text-white outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-white [&_svg]:size-5"
                style={{ background: one.color }}
                onClick={() => act(one, "button")}
              >
                {one.icon}
                {one.name}
              </button>
            ))}
          </div>
        </div>
      </Fold>
      <Fold open={phase === "said"}>
        <div
          className="relative flex h-12 items-center gap-2.5 pr-2 pl-5 text-sm text-white [&_svg]:size-[18px] [&_svg]:shrink-0"
          style={{ background: action?.color }}
          onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={(event) => event.target.matches(":focus-visible") && setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          {action?.icon}
          <p aria-hidden className="min-w-0 flex-1 truncate">
            <span className="font-medium">{action?.done ?? action?.name}</span> {name}
          </p>
          <button ref={undo} type="button" aria-label={`Undo: ${name}`} className="h-9 shrink-0 cursor-pointer rounded-lg px-3 font-medium underline decoration-white/50 underline-offset-4 outline-none hover:decoration-current focus-visible:ring-2 focus-visible:ring-white" onClick={back}>
            Undo
          </button>
          {phase === "said" && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/45 motion-reduce:hidden" style={{ animation: `short-work ${stay}s linear forwards`, animationPlayState: held ? "paused" : "running" }} />}
        </div>
      </Fold>
      <span role="status" className="sr-only">
        {phase === "said" && `${action?.done ?? action?.name}: ${name}`}
      </span>
    </li>
  );
}
