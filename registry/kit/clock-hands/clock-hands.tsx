"use client";

import * as React from "react";
import { MoonIcon, SunIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ClockHandsProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** Time as "HH:MM", from 00:00 to 23:59. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Minutes between two stops of the long hand. */
  step?: number;
  /** Twelve hours with AM and PM. Turn it off for 24 hours. */
  hour12?: boolean;
  /** Width of the clock, in pixels. */
  size?: number;
  /** What the time is for. */
  label?: string;
  /** Sends the time along with a form. */
  name?: string;
}

const DAY = 1440;
const wrap = (value: number, by: number) => ((value % by) + by) % by;
const two = (value: number) => String(value).padStart(2, "0");
const read = (text: string) => {
  const [hour, minute] = text.split(":").map(Number);
  return wrap((hour || 0) * 60 + (minute || 0), DAY);
};
const write = (time: number) => `${two(Math.floor(time / 60))}:${two(time % 60)}`;
/** The turn closest to where a hand already is, so it never spins the long way round. */
const nearest = (from: number, to: number) => from + (wrap(to - from + 180, 360) - 180);

interface Turn {
  time: number;
  hour: number;
  minute: number;
}
const turnTo = (from: Turn, time: number): Turn => ({ time, hour: nearest(from.hour, (time % 720) / 2), minute: nearest(from.minute, (time % 60) * 6) });

/** Pick a time by moving the hands. Pull the long one past twelve and the hour goes along. */
export function ClockHands({ value, defaultValue = "09:00", onValueChange, step = 5, hour12 = true, size = 240, label = "Time", name, className, ...props }: ClockHandsProps) {
  const [turn, setTurn] = React.useState<Turn>(() => {
    const time = read(value ?? defaultValue);
    return { time, hour: (time % 720) / 2, minute: (time % 60) * 6 };
  });
  const [held, setHeld] = React.useState<"hour" | "minute" | null>(null);
  const face = React.useRef<HTMLDivElement>(null);
  const grip = React.useRef({ hand: "minute" as "hour" | "minute", angle: 0, time: 0 });
  if (value !== undefined && read(value) !== turn.time) setTurn(turnTo(turn, read(value)));

  const { time } = turn;
  const hour = Math.floor(time / 60);
  const night = hour < 6 || hour >= 19;

  const go = (next: number) => {
    const at = wrap(Math.round(next), DAY);
    if (at === time) return;
    setTurn(turnTo(turn, at));
    onValueChange?.(write(at));
  };
  const angleOf = (event: React.PointerEvent) => {
    const box = face.current!.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
    return { angle: wrap((Math.atan2(x, -y) * 180) / Math.PI, 360), out: Math.hypot(x, y) / (box.width / 2) };
  };
  const pull = (angle: number) => {
    const hold = grip.current;
    const moved = nearest(hold.angle, angle) - hold.angle;
    hold.angle = angle;
    // The hand keeps its own unrounded place, so slow pulls between two stops still add up.
    hold.time += hold.hand === "minute" ? moved / 6 : moved * 2;
    if (hold.hand === "minute") go(Math.round(hold.time / step) * step);
    else go(Math.round((hold.time - (time % 60)) / 60) * 60 + (time % 60));
  };

  const down = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button) return;
    const { angle, out } = angleOf(event);
    const [toHour, toMinute] = [turn.hour, turn.minute].map((hand) => Math.abs(nearest(0, angle - hand)));
    // Take the hand under the finger. Far from both, the outer half moves the long hand and the inner half the short one.
    const hand = out < 0.5 && (toHour < 24 || toMinute >= 14) && !(toMinute < 8 && toHour > 14) ? "hour" : "minute";
    const start = hand === "hour" ? turn.hour : turn.minute;
    grip.current = { hand, angle: wrap(start, 360), time };
    setHeld(hand);
    event.currentTarget.setPointerCapture(event.pointerId);
    pull(angle);
  };

  const hand = "absolute bottom-1/2 left-1/2 origin-bottom rounded-full transition-[rotate,scale] duration-150 ease-out motion-reduce:transition-none";
  const shown = hour12 ? wrap(hour - 1, 12) + 1 : hour;

  return (
    <div role="group" aria-label={label} className={cn("inline-flex flex-col items-center gap-5", className)} {...props}>
      <div
        ref={face}
        aria-hidden
        onPointerDown={down}
        onPointerMove={(event) => held && pull(angleOf(event).angle)}
        onPointerUp={() => setHeld(null)}
        onPointerCancel={() => setHeld(null)}
        className={cn("relative max-w-full cursor-grab touch-none rounded-full transition-colors duration-700 select-none active:cursor-grabbing motion-reduce:transition-none", night ? "bg-[#1e2740] text-[#e9ecf5]" : "bg-[#f4ead4] text-[#2a2418]")}
        style={{ width: size, aspectRatio: 1, fontSize: size * 0.068 }}
      >
        {Array.from({ length: 60 }, (_, i) => (
          <span key={i} className="absolute inset-y-0 left-1/2" style={{ rotate: `${i * 6}deg` }}>
            <span className={cn("absolute top-[3.5%] left-1/2 h-[2.5%] w-px -translate-x-1/2 bg-current", i % 5 ? "opacity-30" : "h-[4%] w-0.5")} />
          </span>
        ))}
        {Array.from({ length: 12 }, (_, i) => {
          const angle = ((i + 1) * Math.PI) / 6;
          return (
            <span key={i} className="absolute -translate-1/2 font-medium" style={{ left: `${(50 + Math.sin(angle) * 38).toFixed(3)}%`, top: `${(50 - Math.cos(angle) * 38).toFixed(3)}%` }}>
              {i + 1}
            </span>
          );
        })}
        <span className={cn(hand, "-ml-[2%] h-[20%] w-[4%] bg-current", held === "hour" && "scale-x-140")} style={{ rotate: `${turn.hour}deg` }} />
        <span className={cn(hand, "-ml-[1.1%] h-[31%] w-[2.2%] bg-[#e8622c]", held === "minute" && "scale-x-160")} style={{ rotate: `${turn.minute}deg` }} />
        <span className="absolute top-1/2 left-1/2 size-[7%] -translate-1/2 rounded-full bg-current" />
      </div>

      <div className="flex items-center text-4xl font-semibold tracking-tight">
        <Digits label="Hour" pad={!hour12} value={shown} low={hour12 ? 1 : 0} high={hour12 ? 12 : 23} onStep={(by) => go(time + by * 60)} onType={(typed) => go((hour12 ? (typed % 12) + (hour >= 12 ? 12 : 0) : typed) * 60 + (time % 60))} />
        <span aria-hidden className="-mt-1.5">
          :
        </span>
        <Digits label="Minute" value={time % 60} low={0} high={59} onStep={(by) => go((by > 0 ? Math.floor(time / step) + 1 : Math.ceil(time / step) - 1) * step)} onType={(typed) => go(hour * 60 + typed)} />
        <button
          type="button"
          aria-label={hour12 ? `${hour < 12 ? "AM" : "PM"}, switch` : night ? "Night, jump twelve hours" : "Day, jump twelve hours"}
          onClick={() => go(time + 720)}
          className="ml-2 flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full bg-secondary px-3.5 text-sm font-medium tracking-normal text-secondary-foreground outline-none hover:bg-secondary/70 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {night ? <MoonIcon size={18} /> : <SunIcon size={18} />}
          {hour12 && (hour < 12 ? "AM" : "PM")}
        </button>
      </div>
      {name && <input type="hidden" name={name} value={write(time)} />}
    </div>
  );
}

interface DigitsProps {
  label: string;
  value: number;
  low: number;
  high: number;
  /** Writes 9 as 09. */
  pad?: boolean;
  onStep: (by: 1 | -1) => void;
  onType: (value: number) => void;
}

function Digits({ label, value, low, high, pad = true, onStep, onType }: DigitsProps) {
  const [draft, setDraft] = React.useState<string | null>(null);
  return (
    <input
      type="text"
      inputMode="numeric"
      role="spinbutton"
      autoComplete="off"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={low}
      aria-valuemax={high}
      value={draft ?? (pad ? two(value) : String(value))}
      onFocus={(event) => event.target.select()}
      onClick={(event) => event.currentTarget.select()}
      onBlur={() => setDraft(null)}
      onChange={(event) => {
        const typed = event.target.value.replace(/\D/g, "").slice(-2);
        const number = Number(typed);
        setDraft(typed);
        if (typed && number >= low && number <= high) onType(number);
      }}
      onKeyDown={(event) => {
        const way = { ArrowUp: 1, ArrowDown: -1 }[event.key] as 1 | -1 | undefined;
        if (!way) return;
        event.preventDefault();
        setDraft(null);
        onStep(way);
      }}
      className="h-14 w-16 rounded-xl bg-transparent px-2 text-center outline-none first:text-right last-of-type:text-left hover:bg-secondary focus-visible:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
    />
  );
}
