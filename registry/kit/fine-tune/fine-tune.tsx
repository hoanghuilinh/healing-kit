"use client";

import * as React from "react";
import { flushSync } from "react-dom";

import { cn } from "@/lib/utils";

export interface FineTuneProps extends Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** After the number, such as px or %. */
  unit?: string;
  /** Pixels of travel for one step, close to the field. The further away the hand, the more it takes. */
  pace?: number;
  disabled?: boolean;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Sums such as 320/3 or (12+4)*2. Undefined when it is not one. */
function work(text: string): number | undefined {
  const parts = text.match(/\d*\.?\d+|[-+*/()]/g) ?? [];
  if (parts.join("") !== text.replace(/\s/g, "")) return;
  let at = 0;
  const one = (): number => {
    const part = parts[at++];
    if (part === "-") return -one();
    if (part === "+") return one();
    if (part !== "(") return part === undefined ? NaN : Number(part);
    const inside = sum();
    return parts[at++] === ")" ? inside : NaN;
  };
  const product = (): number => {
    let total = one();
    while (parts[at] === "*" || parts[at] === "/") total = parts[at++] === "*" ? total * one() : total / one();
    return total;
  };
  const sum = (): number => {
    let total = product();
    while (parts[at] === "+" || parts[at] === "-") total = parts[at++] === "+" ? total + product() : total - product();
    return total;
  };
  const total = sum();
  return at === parts.length && Number.isFinite(total) ? total : undefined;
}

/** Marks for a stretch of the ruler, as many as there is room for. */
function marks(at: number, scale: number, left: number, right: number, step: number, min: number, max: number) {
  // Numbers need some room between them. The marks in between show up once they are apart enough to count.
  let big = step;
  for (let i = 0; big * scale < 46; i++) big *= [2, 2.5, 2][i % 3];
  const small = Math.max(step, big / 10);
  const strength = clamp((small * scale - 3) / 5, 0, 1);
  const all: { value: number; x: number; big: boolean; fade: number }[] = [];
  for (let i = Math.ceil(Math.max(min, at - left / scale) / small - 1e-6); i * small <= Math.min(max, at + right / scale) + 1e-6; i++) {
    const value = i * small;
    const whole = Math.abs(value / big - Math.round(value / big)) < 1e-4;
    const half = Math.abs((value / big) * 2 - Math.round((value / big) * 2)) < 1e-4;
    all.push({ value, x: (value - at) * scale, big: whole, fade: whole || half ? 1 : strength });
  }
  return all;
}

interface Pull {
  /** What is right under the hand, before it is rounded. */
  raw: number;
  x: number;
  scale: number;
  from: number;
  left: number;
  top: number;
  width: number;
}

const HIGH = 64;

/** A number you set by dragging it. A ruler comes out under your hand, and moving away from it brings the marks further apart. */
export function FineTune({ label, value, defaultValue = 0, onValueChange, min = -Infinity, max = Infinity, step = 1, unit = "", pace = 3, disabled = false, className, ...props }: FineTuneProps) {
  const id = React.useId();
  const [own, setOwn] = React.useState(defaultValue);
  const now = value ?? own;
  const [typed, setTyped] = React.useState<string | null>(null);
  const [pull, setPull] = React.useState<Pull | null>(null);
  const [last, setLast] = React.useState<Pull | null>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const ruler = React.useRef<HTMLDivElement>(null);
  const places = (String(step).split(".")[1] ?? "").length;
  const write = (one: number) => one.toFixed(places).replace("-", "\u2212");

  const set = (to: number) => {
    const next = Number(clamp(Math.round(to / step) * step, min, max).toFixed(places));
    if (next === now) return;
    setOwn(next);
    onValueChange?.(next);
  };

  /** What the text comes to. "+10" and "*2" go on from the number that was there. */
  const read = (text: string) => {
    // A comma in 1,200 is for thousands. In 0,95 it is a point.
    const clean = text
      .replaceAll("\u2212", "-")
      .replace(/(?<![\d.])([1-9]\d{0,2}),(?=\d{3}(?!\d))/g, "$1")
      .replace(/(\d),(?=\d)/g, "$1.")
      .replace(/[^\d.()+*/-]/g, "");
    const further = /^[+*/]/.test(clean) || (min >= 0 && clean.startsWith("-"));
    return work(further ? `(${now})${clean}` : clean);
  };
  const result = typed === null ? undefined : read(typed);
  const enter = () => {
    if (result !== undefined) set(result);
    setTyped(null);
  };

  // The hand, while it holds the number.
  const hand = React.useRef<{ id: number; x: number; y: number; middle: number; going: boolean; off?: boolean; pull: Pull | null }>(null);
  const swallow = React.useRef(false);
  const show = (next: Pull) => {
    hand.current!.pull = next;
    setPull(next);
    setLast(next);
    set(next.raw);
  };
  const drag = (event: React.PointerEvent<HTMLElement>) => {
    const it = hand.current;
    if (!it || it.off || it.id !== event.pointerId) return;
    const [x, y] = [event.clientX, event.clientY];
    if (!it.going) {
      if (Math.abs(x - it.x) < 4) return;
      it.going = true;
      const box = event.currentTarget.getBoundingClientRect();
      const width = Math.min(window.innerWidth - 16, 440);
      const above = box.top - HIGH - 10;
      it.pull = { raw: now, x: it.x, scale: pace / step, from: now, width, left: clamp(box.left + box.width / 2 - width / 2, 8, window.innerWidth - width - 8), top: above > 8 ? above : box.bottom + 10 };
      ruler.current!.showPopover();
    }
    const was = it.pull!;
    // Close to the field it is quick. An open hand further away, and every step takes ten times the way.
    const scale = (pace / step) * (1 + 9 * clamp((Math.abs(y - it.middle) - 32) / 180, 0, 1) ** 1.4);
    show({ ...was, x, scale, raw: clamp(was.raw + (x - was.x) / scale, min, max) });
  };
  const drop = (event: React.PointerEvent, keep: boolean) => {
    const it = hand.current;
    if (!it || it.id !== event.pointerId) return;
    if (it.going) {
      swallow.current = true;
      setTimeout(() => (swallow.current = false), 0);
      if (!keep && !it.off) set(it.pull!.from);
    }
    hand.current = null;
    setPull(null);
  };
  // At the edge of the screen there is no way further, so the ruler comes along by itself.
  const slide = React.useEffectEvent((time: number) => {
    const it = hand.current;
    if (!it?.pull || it.off) return;
    const { x, scale, raw } = it.pull;
    const way = x < 12 ? -1 : x > window.innerWidth - 12 ? 1 : 0;
    if (way) show({ ...it.pull, raw: clamp(raw + (way * time * 0.35) / scale, min, max) });
  });
  const stop = React.useEffectEvent((event: KeyboardEvent) => {
    const it = hand.current;
    if (event.key !== "Escape" || !it?.going || it.off) return;
    event.preventDefault();
    event.stopPropagation();
    set(it.pull!.from);
    // The button is still down. Letting go of it is not a click.
    it.off = true;
    setPull(null);
  });
  const holding = pull !== null;
  React.useEffect(() => {
    const sheet = ruler.current!;
    if (!holding) return;
    let [frame, before] = [0, performance.now()];
    const run = (time: number) => {
      slide(Math.min(50, time - before));
      before = time;
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    const key = (event: KeyboardEvent) => stop(event);
    window.addEventListener("keydown", key, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", key, true);
      if (sheet.matches(":popover-open")) sheet.hidePopover();
    };
  }, [holding]);

  const key = (event: React.KeyboardEvent) => {
    const by = event.shiftKey ? 10 : 1;
    const to = { ArrowUp: now + step * by, ArrowDown: now - step * by, PageUp: now + step * 10, PageDown: now - step * 10, Home: Number.isFinite(min) && typed === null ? min : undefined, End: Number.isFinite(max) && typed === null ? max : undefined }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      setTyped(null);
      set(to);
    } else if (event.key === "Enter") {
      // Selected at once, or the next key someone types comes before the selection and is lost to it.
      flushSync(enter);
      input.current!.select();
    } else if (event.key === "Escape" && typed !== null) {
      event.stopPropagation();
      setTyped(null);
    }
  };

  const seen = pull ?? last;
  // The needle stays on the ruler. Past its end the ruler moves instead.
  const needle = seen ? clamp(seen.x - seen.left, 28, seen.width - 28) : 0;
  return (
    <div
      data-pulling={holding || undefined}
      aria-disabled={disabled || undefined}
      onPointerDown={(event) => {
        if (disabled || event.button || hand.current) return;
        // In the number itself, once someone is writing, a drag selects text as anywhere else.
        if (event.target === input.current && document.activeElement === input.current) return;
        if (event.pointerType === "mouse") event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        const box = event.currentTarget.getBoundingClientRect();
        hand.current = { id: event.pointerId, x: event.clientX, y: event.clientY, middle: box.top + box.height / 2, going: false, pull: null };
      }}
      onPointerMove={drag}
      onPointerUp={(event) => drop(event, true)}
      onPointerCancel={(event) => drop(event, false)}
      onClick={() => {
        if (swallow.current || disabled || document.activeElement === input.current) return;
        input.current!.focus();
        input.current!.select();
      }}
      className={cn(
        "group relative flex h-11 touch-pan-y items-center gap-3 overflow-hidden rounded-xl bg-muted px-3.5 text-sm outline-none select-none has-focus-visible:ring-3 has-focus-visible:ring-ring/60 aria-disabled:opacity-50",
        !disabled && "cursor-ew-resize",
        className,
      )}
      {...props}
    >
      <label htmlFor={id} className="pointer-events-none min-w-0 flex-1 truncate text-foreground/70 transition-colors group-hover:text-foreground group-data-pulling:text-foreground">
        {label}
      </label>
      {typed !== null && result !== undefined && /[-+*/]/.test(typed.trim().slice(1)) && <span className="text-foreground/70">= {write(clamp(Math.round(result / step) * step, min, max))}</span>}
      <span className="flex items-baseline font-medium">
        <input
          ref={input}
          id={id}
          role="spinbutton"
          // The keypad of a phone has no minus.
          inputMode={min < 0 ? "text" : "decimal"}
          autoComplete="off"
          disabled={disabled}
          value={typed ?? write(now)}
          aria-valuenow={now}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-valuetext={`${write(now)}${unit && ` ${unit}`}`}
          onChange={(event) => setTyped(event.target.value)}
          onFocus={(event) => event.target.select()}
          onBlur={enter}
          onKeyDown={key}
          style={{ width: `${(typed ?? write(now)).length + 0.5}ch` }}
          className="max-w-28 cursor-[inherit] bg-transparent text-right outline-none focus:cursor-text"
        />
        {unit && <span className={cn("text-foreground/70", /^\p{L}/u.test(unit) && "ml-0.5")}>{unit}</span>}
      </span>
      {/* The edge of the ruler that will come out. It moves along when the number does. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-3.5 bottom-0 h-1 bg-[repeating-linear-gradient(90deg,currentColor_0_1px,transparent_1px_6px)] mask-x-from-70% opacity-25 transition-[opacity,height,background-position] duration-200 group-hover:h-1.5 group-hover:opacity-60 group-data-pulling:opacity-0 motion-reduce:transition-none"
        style={{ backgroundPositionX: -((now / step) * 6) % 60 }}
      />

      <div
        ref={ruler}
        popover="manual"
        aria-hidden
        className="pointer-events-none fixed inset-auto m-0 overflow-visible bg-transparent p-0 text-popover-foreground opacity-0 transition-[opacity,scale,display,overlay] transition-discrete duration-150 open:opacity-100 motion-safe:scale-95 motion-safe:open:scale-100 starting:open:opacity-0 motion-safe:starting:open:scale-95"
        style={seen ? { left: seen.left, top: seen.top, width: seen.width, height: HIGH, transformOrigin: `${needle}px 100%` } : undefined}
      >
        {seen && (
          <>
            <div className="absolute inset-0 overflow-hidden rounded-2xl border bg-popover shadow-xl shadow-black/15">
              <div className="absolute inset-0 mask-x-from-80%">
                {marks(seen.raw, seen.scale, needle, seen.width - needle, step, min, max).map((mark) => (
                  <span key={mark.value.toFixed(6)} className="absolute bottom-0 h-full" style={{ transform: `translateX(${needle + mark.x}px)` }}>
                    <span className={cn("absolute bottom-0 -ml-px w-0.5 rounded-t-full bg-current", mark.big ? "h-4" : "h-2")} style={{ opacity: mark.fade * (mark.big ? 0.75 : 0.35) }} />
                    {mark.big && <span className="absolute bottom-5 -translate-x-1/2 text-xs text-muted-foreground">{write(mark.value)}</span>}
                  </span>
                ))}
              </div>
              {/* Where it was before. */}
              <span className="absolute bottom-0 -ml-1 size-2 rounded-full border-2 border-current bg-popover" style={{ transform: `translate(${needle + (seen.from - seen.raw) * seen.scale}px, 50%)` }} />
            </div>
            <span className="absolute bottom-0 -ml-px h-7 w-0.5 bg-primary" style={{ transform: `translateX(${needle}px)` }} />
            <span className="absolute top-1 rounded-md bg-primary px-2 py-0.5 text-sm font-semibold whitespace-nowrap text-primary-foreground" style={{ transform: `translateX(${needle}px) translateX(-50%)` }}>
              {write(now)}
              {/^\p{L}/u.test(unit) ? ` ${unit}` : unit}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
