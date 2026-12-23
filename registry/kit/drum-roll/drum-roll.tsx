"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface DrumRollWheel {
  /** What it chooses, such as "Month". Read out by screen readers. */
  name: string;
  options: string[];
  /** Width of this wheel, next to the others. */
  share?: number;
}

export interface DrumRollProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  /** What is being chosen, for screen readers. */
  label: string;
  wheels: DrumRollWheel[];
  /** The option in front on each wheel, counted from 0. */
  value?: number[];
  defaultValue?: number[];
  /** Runs when a wheel has come to rest, not for everything it passes. */
  onValueChange?: (value: number[]) => void;
  /** Height of one row in pixels. The letters follow it. */
  row?: number;
  /** A soft tick for every step, and a tap on phones that can. */
  ticks?: boolean;
}

/** Degrees from one option to the next, and how big that makes the drum, in rows. */
const TURN = 18;
const RADIUS = 180 / Math.PI / TURN;

let sound: AudioContext | undefined;
function tick() {
  navigator.vibrate?.(3);
  sound ??= new AudioContext();
  const [tone, gain] = [sound.createOscillator(), sound.createGain()];
  const now = sound.currentTime;
  tone.type = "triangle";
  tone.frequency.setValueAtTime(1500, now);
  tone.frequency.exponentialRampToValueAtTime(420, now + 0.018);
  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.03);
  tone.connect(gain).connect(sound.destination);
  tone.start(now);
  tone.stop(now + 0.04);
}

/** Choose by rolling: drag, flick, scroll, or just type what you are looking for. */
export function DrumRoll({ label, wheels, value, defaultValue, onValueChange, row = 56, ticks = false, className, style, ...props }: DrumRollProps) {
  const [own, setOwn] = React.useState(() => defaultValue ?? wheels.map(() => 0));
  const now = value ?? own;
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("relative flex w-full gap-1 text-[calc(var(--row)*0.6)] leading-none font-semibold tracking-tight select-none", className)}
      style={{ "--row": `${row}px`, ...style } as React.CSSProperties}
      {...props}
    >
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-(--row) -translate-y-1/2 rounded-2xl bg-foreground/6" />
      {wheels.map((wheel, i) => (
        <Wheel
          key={wheel.name}
          {...wheel}
          at={Math.max(0, Math.min(wheel.options.length - 1, now[i] ?? 0))}
          row={row}
          ticks={ticks}
          onRest={(at) => {
            const next = wheels.map((one, k) => (k === i ? at : Math.min(one.options.length - 1, now[k] ?? 0)));
            setOwn(next);
            onValueChange?.(next);
          }}
        />
      ))}
    </div>
  );
}

function Wheel({ name, options, share = 1, at, row, ticks, onRest }: DrumRollWheel & { at: number; row: number; ticks: boolean; onRest: (at: number) => void }) {
  const wheel = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const [first] = React.useState(at);
  /** Where it is heading, what is in front right now, and what is still running. */
  const live = React.useRef({ aim: at, front: at, frame: 0, clock: 0, typed: "", typing: 0 });
  const hand = React.useRef<{ y: number; from: number; moved: boolean; trail: [number, number][] } | null>(null);
  const last = options.length - 1;

  const halt = () => {
    cancelAnimationFrame(live.current.frame);
    live.current.frame = 0;
    if (wheel.current) wheel.current.style.scrollSnapType = "";
  };
  const roll = (node: HTMLElement, to: number) => {
    const aim = (live.current.aim = Math.max(0, Math.min(last, Math.round(to))));
    halt();
    const from = node.scrollTop / row;
    const far = Math.abs(aim - from);
    if (far < 0.02 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.scrollTop = aim * row;
      return;
    }
    node.style.scrollSnapType = "none";
    const long = Math.min(1100, 240 + 170 * Math.sqrt(far));
    const start = performance.now();
    const step = (time: number) => {
      const part = Math.min(1, Math.max(0, time - start) / long);
      node.scrollTop = (from + (aim - from) * (1 - (1 - part) ** 4)) * row;
      if (part < 1) live.current.frame = requestAnimationFrame(step);
      else halt();
    };
    live.current.frame = requestAnimationFrame(step);
  };

  const place = React.useEffectEvent((node: HTMLElement) => {
    // Until now the first choice was in front without any scrolling. From here on the wheel really turns.
    (node.firstElementChild as HTMLElement).style.translate = "none";
    node.scrollTop = at * row;
  });
  React.useLayoutEffect(() => {
    const now = live.current;
    place(wheel.current!);
    return () => {
      cancelAnimationFrame(now.frame);
      clearTimeout(now.clock);
    };
  }, [row]);
  const follow = React.useEffectEvent((node: HTMLElement) => {
    if (live.current.aim !== at) roll(node, at);
  });
  React.useEffect(() => follow(wheel.current!), [at]);

  /** Tells the outside what is in front, once nothing moves any more. */
  const rest = () => {
    clearTimeout(live.current.clock);
    live.current.clock = window.setTimeout(() => {
      // The last bit of a roll is too small to scroll, but it is still rolling.
      if (hand.current || live.current.frame) return rest();
      live.current.aim = live.current.front;
      if (live.current.front !== at) onRest(live.current.front);
    }, 110);
  };
  const passed = (event: React.UIEvent<HTMLDivElement>) => {
    const node = event.currentTarget;
    const where = node.scrollTop / row;
    node.style.setProperty("--at", where.toFixed(3));
    const front = Math.max(0, Math.min(last, Math.round(where)));
    if (front !== live.current.front) {
      live.current.front = front;
      if (ticks && navigator.userActivation?.hasBeenActive !== false) tick();
    }
    rest();
  };

  const type = (node: HTMLElement, key: string) => {
    const now = live.current;
    clearTimeout(now.typing);
    now.typing = window.setTimeout(() => (now.typed = ""), 900);
    const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const find = (typed: string) => options.findIndex((option) => plain(option).startsWith(plain(typed)));
    now.typed += key;
    if (find(now.typed) < 0) now.typed = key;
    const found = find(now.typed);
    if (found >= 0) roll(node, found);
  };

  return (
    <div
      ref={wheel}
      role="listbox"
      aria-label={name}
      aria-activedescendant={`${id}-${at}`}
      tabIndex={0}
      onScroll={passed}
      onWheel={halt}
      onKeyDown={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const aim = live.current.aim;
        const to = { ArrowDown: aim + 1, ArrowUp: aim - 1, PageDown: aim + 5, PageUp: aim - 5, Home: 0, End: last }[event.key];
        if (to !== undefined) roll(event.currentTarget, to);
        else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          const beside = event.key === "ArrowRight" ? wheel.current!.nextElementSibling : wheel.current!.previousElementSibling;
          if (beside?.role === "listbox") (beside as HTMLElement).focus();
        } else if (event.key.length === 1 && event.key !== " ") type(event.currentTarget, event.key);
        else return;
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        halt();
        // A finger scrolls the wheel by itself. A mouse needs a hand.
        if (event.pointerType !== "mouse" || event.button) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.style.scrollSnapType = "none";
        hand.current = { y: event.clientY, from: event.currentTarget.scrollTop, moved: false, trail: [] };
      }}
      onPointerMove={(event) => {
        const held = hand.current;
        if (!held) return;
        const by = event.clientY - held.y;
        if (Math.abs(by) > 3) held.moved = true;
        if (!held.moved) return;
        event.currentTarget.scrollTop = held.from - by;
        held.trail = [...held.trail.filter(([, time]) => event.timeStamp - time < 90), [event.clientY, event.timeStamp]];
      }}
      onPointerUp={(event) => {
        const held = hand.current;
        hand.current = null;
        if (!held) return;
        const where = event.currentTarget.scrollTop / row;
        if (held.moved) {
          const fresh = held.trail.filter(([, time]) => event.timeStamp - time < 90);
          const speed = fresh.length > 1 ? (fresh.at(-1)![0] - fresh[0][0]) / Math.max(8, fresh.at(-1)![1] - fresh[0][1]) : 0;
          return roll(event.currentTarget, where - (speed * 260) / row);
        }
        // A press on what is further round the drum brings it to the front.
        const box = event.currentTarget.getBoundingClientRect();
        const off = (event.clientY - box.top - box.height / 2) / row / RADIUS;
        roll(event.currentTarget, where + (Math.asin(Math.max(-1, Math.min(1, off))) * 180) / Math.PI / TURN);
      }}
      onPointerCancel={(event) => {
        hand.current = null;
        roll(event.currentTarget, live.current.front);
      }}
      className="relative h-[calc(var(--row)*5)] min-w-0 cursor-grab snap-y snap-mandatory [scrollbar-width:none] overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl mask-[linear-gradient(transparent,#000_28%,#000_72%,transparent)] outline-none before:pointer-events-none before:sticky before:top-[calc(var(--row)*2)] before:-mb-[var(--row)] before:block before:h-(--row) before:rounded-2xl focus-visible:before:ring-3 focus-visible:before:ring-ring/50 focus-visible:before:ring-inset active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
      style={{ flex: `${share} 1 0`, "--at": first } as React.CSSProperties}
    >
      <div role="presentation" className="py-[calc(var(--row)*2)]" style={{ translate: `0 ${-first * row}px` }}>
        {options.map((option, i) => (
          <div
            key={option}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === at}
            className="flex h-(--row) snap-center items-center justify-center whitespace-nowrap [--d:calc(var(--i)-var(--at))] [--turn:clamp(-90deg,calc(var(--d)*var(--step)),90deg)]"
            style={
              {
                "--i": i,
                "--step": `${TURN}deg`,
                opacity: "calc((1 - min(1, max(var(--d), var(--d) * -1)) * 0.62) * cos(var(--turn)))",
                transform: `perspective(calc(var(--row) * 12)) translate3d(0, calc(var(--row) * (sin(var(--turn)) * ${RADIUS.toFixed(4)} - var(--d))), calc(var(--row) * (cos(var(--turn)) - 1) * ${RADIUS.toFixed(4)})) rotateX(calc(var(--turn) * -1))`,
              } as React.CSSProperties
            }
          >
            {option}
          </div>
        ))}
      </div>
    </div>
  );
}
