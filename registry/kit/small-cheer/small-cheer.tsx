"use client";

import * as React from "react";
import { HeartIcon } from "@healing-icons/react";
import { HeartIcon as HeartFullIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface SmallCheerProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What everyone else gave. */
  count?: number;
  /** What this person gave before. */
  defaultGiven?: number;
  /** The most one person can give. */
  max?: number;
  onGive?: (given: number) => void;
  /** Name of one, for the label. */
  noun?: string;
  /** Color of the heart and what flies off it. */
  color?: string;
  /** Bits that fly off with every press. */
  bits?: number;
}

const TURN = 2 * Math.PI;

/** A like button for people who really mean it. Press again, or hold it down, until the ring is full. */
export function SmallCheer({ count = 0, defaultGiven = 0, max = 12, onGive, noun = "heart", color = "#e5484d", bits = 7, className, ...props }: SmallCheerProps) {
  const [given, setGiven] = React.useState(defaultGiven);
  const now = React.useRef(defaultGiven);
  const sky = React.useRef<HTMLSpanElement>(null);
  const face = React.useRef<HTMLSpanElement>(null);
  const clock = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const held = React.useRef(false);

  React.useEffect(() => () => clearTimeout(clock.current), []);

  const burst = (full: boolean) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    face.current!.animate([{ scale: 1 }, { scale: 0.82, offset: 0.25 }, { scale: 1.16, offset: 0.6 }, { scale: 1 }], { duration: 280, easing: "ease-out" });
    const total = full ? bits * 3 : bits;
    for (let i = 0; i < total; i++) {
      const bit = document.createElement("span");
      const angle = full ? (i / total) * TURN : -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const far = (full ? 46 : 38) + Math.random() * 16;
      const size = 3 + Math.random() * 4;
      bit.style.cssText = `position:absolute;left:50%;top:50%;width:${size}px;height:${size}px;margin:${-size / 2}px;border-radius:9px;background:${color}`;
      sky.current!.append(bit);
      const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
      bit.animate(
        [
          { transform: `translate(${x * 0.4}px, ${y * 0.4}px) scale(1)`, opacity: 1 },
          { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${x * 1.08}px, ${y + 14}px) scale(0)`, opacity: 0.6 },
        ],
        { duration: 520 + Math.random() * 260, easing: "cubic-bezier(0.15, 0.7, 0.4, 1)", fill: "both" },
      ).onfinish = () => bit.remove();
    }
  };
  const set = (next: number) => {
    now.current = next;
    setGiven(next);
    onGive?.(next);
  };
  const give = () => {
    if (now.current >= max) return false;
    set(now.current + 1);
    burst(now.current === max);
    return true;
  };
  const stop = () => clearTimeout(clock.current);

  const plural = (n: number) => `${n} ${noun}${n === 1 ? "" : "s"}`;
  const share = given / max;

  return (
    <div className={cn("inline-flex items-center gap-3", className)} {...props}>
      <button
        type="button"
        aria-label={given >= max ? `You gave all ${plural(max)}` : given ? `Give one more ${noun}, ${given} of ${max} given` : `Give a ${noun}`}
        aria-disabled={given >= max || undefined}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          held.current = false;
          let gap = 180;
          // Holding gives faster and faster.
          const again = () => {
            held.current = true;
            gap = Math.max(70, gap * 0.9);
            if (give()) clock.current = setTimeout(again, gap);
          };
          clock.current = setTimeout(again, 380);
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(event) => event.preventDefault()}
        onClick={() => !held.current && give()}
        className="relative grid size-16 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-default"
      >
        <span aria-hidden className="absolute inset-0 rounded-full bg-muted" />
        <span
          aria-hidden
          className="absolute inset-0 rounded-full transition-[--given] duration-200 ease-out [mask:radial-gradient(closest-side,transparent_calc(100%-4px),black_calc(100%-3px))] motion-reduce:transition-none"
          style={{ background: `conic-gradient(${color} ${share * 360}deg, transparent 0)` }}
        />
        <span ref={sky} aria-hidden className="pointer-events-none absolute inset-0" />
        <span ref={face} aria-hidden className="relative grid place-items-center">
          <HeartIcon size={26} className={cn("text-foreground/70 transition-opacity duration-150", given > 0 && "opacity-0")} />
          {/* Fills from the bottom, like a glass. */}
          <span className="absolute inset-0 transition-[clip-path] duration-250 ease-out motion-reduce:transition-none" style={{ color, clipPath: `inset(${given ? (1 - Math.max(0.24, share)) * 100 : 100}% 0 0 0)` }}>
            <HeartFullIcon size={26} />
          </span>
          {given > 0 && <HeartIcon size={26} className="absolute" style={{ color }} />}
        </span>
      </button>
      <div className="leading-tight">
        <p className="text-lg font-semibold tabular-nums">{(count + given).toLocaleString("en")}</p>
        {given > 0 ? (
          <button type="button" onClick={() => set(0)} className="-m-2 rounded-md p-2 text-sm text-muted-foreground underline decoration-foreground/25 underline-offset-3 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            Take back {given}
          </button>
        ) : (
          <p className="text-sm text-muted-foreground">{count === 1 ? noun : `${noun}s`}</p>
        )}
      </div>
    </div>
  );
}
