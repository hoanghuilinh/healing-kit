"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface TurnItUpProps extends Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Where a double press takes it back to. The knob also catches there for a moment on its way past. */
  rest?: number;
  /** What a screen reader says, such as "40 percent". */
  format?: (value: number) => string;
  /** Pixels from edge to edge, marks included. In a narrower place it shrinks to fit. */
  size?: number;
  /** Color of the marks that are lit. */
  color?: string;
}

const SWEEP = 270;
const MARKS = 46;

/** A knob. Turn it, push it with the arrow keys, or type the number you want. */
export function TurnItUp({ label, value, defaultValue = 0, onValueChange, min = 0, max = 100, step = 1, rest, format = String, size = 168, color = "currentColor", className, style, ...props }: TurnItUpProps) {
  const dial = React.useRef<HTMLDivElement>(null);
  const [own, setOwn] = React.useState(defaultValue);
  const [held, setHeld] = React.useState(false);
  // How far it is pushed past its stop, in degrees.
  const [past, setPast] = React.useState(0);
  const [typed, setTyped] = React.useState("");
  const id = React.useId();
  const now = value ?? own;
  const span = max - min;
  const angle = -SWEEP / 2 + ((now - min) / span) * SWEEP;

  const set = (to: number) => {
    const places = (String(step).split(".")[1] ?? "").length;
    const next = Number(Math.max(min, Math.min(max, min + Math.round((to - min) / step) * step)).toFixed(places));
    if (next === now) return;
    // Phones that can will tick when it reaches an end or the resting place.
    if (held && [min, max, rest].includes(next)) navigator.vibrate?.(8);
    setOwn(next);
    onValueChange?.(next);
  };

  const hand = React.useRef({ id: -1, last: null as number | null, raw: 0 });
  const point = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
    // Right at the center a direction means nothing.
    return Math.hypot(x, y) < 9 ? null : (Math.atan2(x, -y) * 180) / Math.PI;
  };
  const turn = (event: React.PointerEvent) => {
    const it = hand.current;
    if (it.id !== event.pointerId) return;
    const at = point(event);
    if (at !== null && it.last !== null) {
      const by = at - it.last;
      // The short way round. A hand further out turns it in finer steps, as with any lever.
      it.raw += ((by - Math.round(by / 360) * 360) / SWEEP) * span;
      it.raw = Math.max(min - span * 0.08, Math.min(max + span * 0.08, it.raw));
      const inside = Math.max(min, Math.min(max, it.raw));
      setPast(((it.raw - inside) / span) * SWEEP * 0.35);
      set(rest !== undefined && Math.abs(inside - rest) < span * 0.022 ? rest : inside);
    }
    it.last = at;
  };
  const drop = (event: React.PointerEvent) => {
    if (hand.current.id !== event.pointerId) return;
    hand.current.id = -1;
    setHeld(false);
    setPast(0);
  };

  const enter = (text: string) => {
    setTyped("");
    const to = parseFloat(text.replace(",", "."));
    if (!Number.isNaN(to)) set(to);
  };
  const settle = React.useEffectEvent(() => enter(typed));
  React.useEffect(() => {
    if (!typed) return;
    const timer = setTimeout(() => settle(), 1400);
    return () => clearTimeout(timer);
  }, [typed]);

  const roll = React.useEffectEvent((by: number) => set(now + by * step));
  React.useEffect(() => {
    const node = dial.current!;
    let left = 0;
    const wheel = (event: WheelEvent) => {
      // Only once someone has taken hold of it. Until then the wheel belongs to the page.
      if (document.activeElement !== node || event.ctrlKey) return;
      event.preventDefault();
      left += event.deltaY * (event.deltaMode ? 30 : 1);
      const steps = Math.trunc(left / 20);
      left -= steps * 20;
      if (steps) roll(-steps);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, []);

  const key = (event: React.KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const big = event.shiftKey ? 10 : 1;
    const moves: Record<string, number> = { ArrowUp: now + step * big, ArrowRight: now + step * big, ArrowDown: now - step * big, ArrowLeft: now - step * big, PageUp: now + span / 10, PageDown: now - span / 10, Home: min, End: max };
    if (event.key in moves) {
      setTyped("");
      set(moves[event.key]);
    } else if (/^[\d.,-]$/.test(event.key)) setTyped((typed + event.key).slice(0, 6));
    else if (typed && event.key === "Enter") enter(typed);
    else if (typed && event.key === "Escape") setTyped("");
    else if (typed && event.key === "Backspace") setTyped(typed.slice(0, -1));
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className={cn("@container inline-grid max-w-full justify-items-center", className)} style={{ width: size, ...style }} {...props}>
      <div
        ref={dial}
        role="slider"
        tabIndex={0}
        aria-labelledby={id}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={now}
        aria-valuetext={format(now)}
        data-held={held || undefined}
        onKeyDown={key}
        onBlur={() => typed && enter(typed)}
        onDoubleClick={() => set(rest ?? defaultValue)}
        onPointerDown={(event) => {
          if (event.button || hand.current.id >= 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          hand.current = { id: event.pointerId, last: point(event), raw: now };
          setHeld(true);
          setTyped("");
        }}
        onPointerMove={turn}
        onPointerUp={drop}
        onPointerCancel={drop}
        className="group relative aspect-square w-full cursor-grab touch-none rounded-full outline-none select-none active:cursor-grabbing"
      >
        <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 size-full" style={{ color }}>
          {Array.from({ length: MARKS }, (_, i) => {
            const at = -SWEEP / 2 + (i / (MARKS - 1)) * SWEEP;
            // The marks lean out where the knob points, like grass around a stone.
            const near = Math.exp(-(((at - angle - past) / 15) ** 2));
            return (
              <line
                key={i}
                x1={0}
                x2={0}
                y1={-77}
                y2={-84 - near * (held ? 13 : 8)}
                transform={`rotate(${at})`}
                stroke="currentColor"
                strokeWidth={2.6}
                strokeLinecap="round"
                className={cn("transition-[opacity] duration-200 motion-reduce:transition-none", at <= angle + 0.5 && now > min ? "opacity-100" : "opacity-22")}
              />
            );
          })}
        </svg>
        {/* The light stays where it is, only the notch goes around. That is what makes it look turned and not redrawn. */}
        <div className="absolute inset-[17%] rounded-full bg-linear-to-b from-white to-neutral-300 shadow-[0_1px_1px_#fff_inset,0_10px_18px_-6px_rgb(0_0_0/.35),0_2px_4px_rgb(0_0_0/.2)] ring-1 ring-black/10 transition-[scale] duration-200 group-focus-visible:ring-3 group-focus-visible:ring-ring group-data-held:scale-98 motion-reduce:transition-none dark:from-neutral-600 dark:to-neutral-900 dark:shadow-[0_1px_1px_#fff3_inset,0_10px_18px_-6px_#000,0_2px_4px_#0008] dark:ring-white/10 dark:group-focus-visible:ring-ring">
          <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_20deg,#fff0,#fffb_9%,#fff0_20%,#0001_35%,#fff0_50%,#fffb_59%,#fff0_70%,#0001_85%,#fff0)] opacity-80 dark:opacity-10" />
          <div className={cn("absolute inset-0", !held && "transition-[rotate] duration-250 ease-out motion-reduce:transition-none")} style={{ rotate: `${angle + past}deg` }}>
            <span className="absolute top-[7%] left-1/2 h-[14%] w-[4.5%] -translate-x-1/2 rounded-full bg-neutral-950 dark:bg-white" />
          </div>
          <div className="absolute inset-[27%] grid place-items-center rounded-full bg-linear-to-b from-neutral-200 to-white text-neutral-950 dark:from-neutral-900 dark:to-neutral-700 dark:text-white">
            <span aria-hidden className={cn("text-[12cqw] font-semibold tracking-tight", typed && "underline decoration-2 underline-offset-4")}>
              {typed || now}
            </span>
          </div>
        </div>
      </div>
      <span id={id} className="-mt-[6%] font-medium">
        {label}
      </span>
      <span role="status" className="sr-only">
        {typed && `Setting ${typed}`}
      </span>
    </div>
  );
}
