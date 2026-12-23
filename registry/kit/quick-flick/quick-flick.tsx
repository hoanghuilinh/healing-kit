"use client";

import * as React from "react";
import { XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface QuickFlickItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Shown in red, for what takes something away. */
  danger?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface QuickFlickProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** Two to eight of them. The first one is at the top, the others follow clockwise. Keep the places the same, hands remember them. */
  items: QuickFlickItem[];
  /** Name of the menu, for screen readers. */
  label: string;
  onSelect?: (id: string) => void;
  /** Also opens with the main button. For something that has no other use for a press. */
  press?: boolean;
  /** How long to hold still before it opens, in milliseconds. A flick does not wait for it. */
  delay?: number;
  /** Width of the ring, in pixels. */
  size?: number;
}

interface Ring {
  x: number;
  y: number;
  /** Which one is lit. -1 for none. */
  at: number;
  /** Where the light points, in degrees. It keeps counting, so it never takes the long way around. */
  turn: number;
  /** Whether it was dark before, and the light has nowhere to come from. */
  fresh: boolean;
  /** Stays open without a hand on it. */
  stay: boolean;
  touch: boolean;
  gone?: boolean;
}

/** Shows an element above everything else on the page, whatever it sits in. */
const lift = (node: HTMLElement | null) => node?.showPopover?.();
const clamp = (value: number, low: number, high: number) => (low > high ? (low + high) / 2 : Math.max(low, Math.min(high, value)));

/** One piece of the ring, pointing up, with round corners. */
function slice(half: number, outer: number, inner: number, round: number) {
  const point = (r: number, side: number) => {
    const angle = side * (half - Math.asin(Math.min(1, (round + 2) / r)));
    return `${(Math.sin(angle) * r).toFixed(2)} ${(-Math.cos(angle) * r).toFixed(2)}`;
  };
  const [far, near] = [outer - round - 5, inner + round + 5];
  return `M${point(far, -1)}A${far} ${far} 0 0 1 ${point(far, 1)}L${point(near, 1)}A${near} ${near} 0 0 0 ${point(near, -1)}Z`;
}

/** A menu around your pointer. Right-click or hold to open it, and once your hand knows the way, just flick. */
export function QuickFlick({ ref, items, label, onSelect, press = false, delay = 200, size = 264, className, children, ...props }: QuickFlickProps) {
  const area = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => area.current!);
  const [ring, setRing] = React.useState<Ring>();
  const [trail, setTrail] = React.useState<{ x: number; y: number; angle: number; far: number; item: QuickFlickItem; key: number }>();
  const hand = React.useRef<{ id: number; x: number; y: number; nowX: number; nowY: number; moved: boolean; touch: boolean } | null>(null);
  const clock = React.useRef(0);
  const ended = React.useRef(-1e4);
  const back = React.useRef<HTMLElement | null>(null);
  const menu = React.useRef<HTMLDivElement>(null);
  const count = items.length;
  const step = 360 / count;
  const [outer, inner] = [size / 2, size * 0.18];
  const awake = ring && !ring.gone;

  /** Which one lies in that direction. */
  const toward = (dx: number, dy: number) => (Math.hypot(dx, dy) < inner ? -1 : Math.round((Math.atan2(dx, -dy) * 180) / Math.PI / step + count) % count);
  const light = (from: Ring, at: number): Ring => (at === from.at ? from : { ...from, at, fresh: from.at < 0, turn: at < 0 ? from.turn : from.at < 0 ? at * step : from.turn + ((((at * step - from.turn) % 360) + 540) % 360) - 180 });

  const show = (x: number, y: number, more: Partial<Ring> = {}) => {
    const edge = outer + 8;
    const next: Ring = { x: clamp(x, edge, window.innerWidth - edge), y: clamp(y, edge + (more.touch ? 44 : 0), window.innerHeight - edge), at: -1, turn: 0, fresh: true, stay: false, touch: false, ...more };
    const held = hand.current;
    setTrail(undefined);
    setRing(held?.moved ? light(next, toward(held.nowX - next.x, held.nowY - next.y)) : next);
  };
  const hide = () => {
    clearTimeout(clock.current);
    if (ring) setRing({ ...ring, gone: true });
    back.current?.focus({ preventScroll: true });
    back.current = null;
  };
  const pick = (at: number) => {
    const item = items[at];
    if (!item || item.disabled) return;
    hide();
    item.onSelect?.();
    onSelect?.(item.id);
  };
  const wait = () => {
    clearTimeout(clock.current);
    clock.current = window.setTimeout(() => {
      const held = hand.current;
      if (!held) return;
      if (held.touch) navigator.vibrate?.(8);
      show(held.x, held.y, { touch: held.touch });
    }, delay * (hand.current?.touch && !press ? 2 : 1));
  };

  // What is on its way out, and the streak of a flick, clear up after themselves.
  React.useEffect(() => {
    if (!ring?.gone) return;
    const later = setTimeout(() => setRing(undefined), 180);
    return () => clearTimeout(later);
  }, [ring?.gone]);
  React.useEffect(() => {
    if (!trail) return;
    const later = setTimeout(() => setTrail(undefined), 950);
    return () => clearTimeout(later);
  }, [trail]);
  React.useEffect(() => () => clearTimeout(clock.current), []);
  // A menu without a hand on it takes the keyboard.
  React.useEffect(() => {
    if (!ring?.stay || ring.gone) return;
    const node = menu.current!;
    if (!node.contains(document.activeElement)) node.focus({ preventScroll: true });
  }, [ring?.stay, ring?.gone]);
  // A finger that holds the menu must not scroll the page. Only a listener that is not passive may say so.
  const busy = React.useEffectEvent(() => !!awake);
  React.useEffect(() => {
    const node = area.current!;
    const stop = (event: TouchEvent) => {
      if (busy() && event.cancelable) event.preventDefault();
    };
    node.addEventListener("touchmove", stop, { passive: false });
    return () => node.removeEventListener("touchmove", stop);
  }, []);

  const down = (event: React.PointerEvent<HTMLDivElement>) => {
    const inside = menu.current?.contains(event.target as Node);
    const touch = event.pointerType === "touch";
    const wanted = event.button === 2 || (event.button === 0 && !event.ctrlKey && !awake && (press || touch));
    if (!wanted || hand.current) return;
    if (!inside && !awake) back.current = document.activeElement as HTMLElement;
    if (awake) setRing(undefined);
    hand.current = { id: event.pointerId, x: event.clientX, y: event.clientY, nowX: event.clientX, nowY: event.clientY, moved: false, touch };
    event.currentTarget.setPointerCapture(event.pointerId);
    wait();
  };
  const move = (event: React.PointerEvent) => {
    const held = hand.current;
    if (held && event.pointerId === held.id) {
      const far = Math.hypot(event.clientX - held.x, event.clientY - held.y);
      if (!awake && held.touch && !press && far > 9) {
        // This finger wants to scroll.
        clearTimeout(clock.current);
        hand.current = null;
        return;
      }
      // Whoever stops on the way, or never starts, gets to see the menu.
      if (Math.hypot(event.clientX - held.nowX, event.clientY - held.nowY) > 3 && !awake) wait();
      [held.nowX, held.nowY] = [event.clientX, event.clientY];
      held.moved ||= far > 6;
      if (!held.moved) return;
    }
    if (!awake) return;
    const [dx, dy] = [event.clientX - ring.x, event.clientY - ring.y];
    const next = light(ring, held || Math.hypot(dx, dy) < outer * 1.5 ? toward(dx, dy) : -1);
    if (next !== ring) setRing(next);
  };
  const up = (event: React.PointerEvent) => {
    const held = hand.current;
    if (!held || event.pointerId !== held.id) return;
    hand.current = null;
    clearTimeout(clock.current);
    ended.current = event.timeStamp;
    const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
    const far = Math.hypot(dx, dy);
    if (awake) {
      if (ring.at >= 0 && held.moved) pick(ring.at);
      else setRing({ ...ring, stay: true });
    } else if (far > 22) {
      const at = Math.round((Math.atan2(dx, -dy) * 180) / Math.PI / step + count) % count;
      if (items[at].disabled) return;
      setTrail({ x: held.x, y: held.y, angle: at * step, far: Math.max(90, Math.min(170, far)), item: items[at], key: event.timeStamp });
      pick(at);
    } else if (!held.touch || press) show(event.clientX, event.clientY, { stay: true, touch: held.touch });
  };
  const byKey = (target: Element) => {
    const box = target.getBoundingClientRect();
    back.current = document.activeElement as HTMLElement;
    show(box.left + box.width / 2, box.top + box.height / 2, { stay: true, at: 0 });
  };
  const keys = (event: React.KeyboardEvent) => {
    if (!awake) {
      if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
      event.preventDefault();
      return byKey(event.target as Element);
    }
    const from = ring.at;
    const letter = items.findIndex((item, i) => i !== from && item.label.toLowerCase().startsWith(event.key.toLowerCase()));
    const to = { ArrowRight: from + 1, ArrowDown: from + 1, ArrowLeft: from < 0 ? count - 1 : from - 1, ArrowUp: from < 0 ? 0 : from - 1, Home: 0, End: count - 1 }[event.key];
    if (event.key === "Escape" || event.key === "Tab") hide();
    else if (Number(event.key) > 0 && Number(event.key) <= count) pick(Number(event.key) - 1);
    else if (to !== undefined || (event.key.length === 1 && letter >= 0)) menu.current!.querySelectorAll<HTMLElement>('[role="menuitem"]')[to === undefined ? letter : (to + count) % count].focus();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const lit = ring && ring.at >= 0 ? items[ring.at] : undefined;
  const [leanX, leanY] = ring && ring.at >= 0 ? [Math.sin((ring.at * step * Math.PI) / 180), -Math.cos((ring.at * step * Math.PI) / 180)] : [0, 0];
  return (
    <div
      ref={area}
      className={cn("[-webkit-touch-callout:none] pointer-coarse:select-none", press && "touch-none select-none", className)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        hand.current = null;
        hide();
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        // Most of the time a pointer has taken care of it already. Some presses only show up here, like a click with Control on a Mac.
        if (awake || hand.current || event.timeStamp - ended.current < 400) return;
        back.current = document.activeElement as HTMLElement;
        show(event.clientX, event.clientY, { stay: true });
      }}
      onKeyDown={keys}
      onClick={(event) => {
        if (press && !awake && event.detail === 0 && !menu.current?.contains(event.target as Node)) byKey(event.target as Element);
      }}
      onDragStart={(event) => event.preventDefault()}
      {...props}
    >
      {children}
      {(ring || trail) && (
        <div
          ref={lift}
          popover="manual"
          className={cn("fixed inset-0 z-50 size-full max-h-none max-w-none cursor-default touch-none overflow-hidden bg-transparent text-popover-foreground select-none", (!awake || !ring.stay) && "pointer-events-none")}
          onClick={(event) => {
            event.stopPropagation();
            if (!awake || event.timeStamp - ended.current < 40) return;
            const [dx, dy] = [event.clientX - ring.x, event.clientY - ring.y];
            const at = Math.hypot(dx, dy) < outer + 20 ? toward(dx, dy) : -1;
            if (at < 0) hide();
            else pick(at);
          }}
        >
          <style href="quick-flick" precedence="default">{`@keyframes quick-flick-streak{from{clip-path:inset(-9px 100% -9px -9px)}22%,45%{clip-path:inset(-9px)}to{clip-path:inset(-9px -9px -9px 100%);opacity:0}}@keyframes quick-flick-name{from{opacity:0;scale:.7}18%{opacity:1;scale:1.04}28%,75%{opacity:1;scale:1}to{opacity:0}}`}</style>
          {ring && (
            <div
              ref={menu}
              role="menu"
              aria-label={label}
              tabIndex={-1}
              data-gone={ring.gone}
              className="group/ring absolute -translate-1/2 rounded-full outline-none"
              style={{ left: ring.x, top: ring.y, width: size, height: size }}
            >
              <div
                className="absolute inset-0 transition-[transform,opacity,scale] duration-250 ease-[cubic-bezier(0.2,1.2,0.4,1)] group-data-gone/ring:opacity-0 group-data-gone/ring:duration-150 group-data-gone/ring:ease-out motion-safe:group-data-gone/ring:scale-92 motion-reduce:transform-none! motion-reduce:transition-opacity motion-safe:starting:scale-70 starting:opacity-0"
                style={{ "--in": `${inner}px`, transform: `perspective(${size * 2.6}px) rotate3d(${(-leanY).toFixed(3)}, ${leanX.toFixed(3)}, 0, ${lit ? 11 : 0}deg)` } as React.CSSProperties}
              >
                {/* What it hides stays visible through the middle, in the shade of the ring. */}
                <span className="absolute inset-[calc(50%-var(--in))] rounded-full shadow-[inset_0_5px_14px_rgb(0_0_0/0.35)]" />
                <span className="absolute inset-0 rounded-full mask-[radial-gradient(circle,transparent_calc(var(--in)+0.5px),#000_calc(var(--in)+1px))] mask-size-[200%] mask-center mask-no-clip shadow-[0_20px_44px_-10px_rgb(0_0_0/0.38),0_4px_12px_rgb(0_0_0/0.14)]">
                  <span className="absolute inset-0 rounded-full bg-popover" />
                </span>
                <svg aria-hidden viewBox={`${-outer} ${-outer} ${size} ${size}`} className="absolute inset-0 size-full overflow-visible">
                  <circle r={outer - 0.5} className="fill-none stroke-foreground/12" />
                  <circle r={inner + 0.5} className="fill-none stroke-foreground/12" />
                  <path
                    d={slice(Math.PI / count, outer, inner, 9)}
                    strokeWidth={18}
                    strokeLinejoin="round"
                    className={cn("fill-foreground stroke-foreground transition-[rotate,opacity,fill,stroke] duration-250 ease-[cubic-bezier(0.2,1.3,0.4,1)] motion-reduce:transition-none", lit?.danger && "fill-[#d3281d] stroke-[#d3281d]", lit?.disabled && "opacity-15", !lit && "opacity-0", ring.fresh && "transition-[opacity]")}
                    style={{ rotate: `${ring.turn}deg` }}
                  />
                </svg>
                {items.map((item, i) => {
                  const angle = (i * step * Math.PI) / 180;
                  const far = (outer + inner) / 2 + 1;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      aria-disabled={item.disabled || undefined}
                      onFocus={() => setRing(light(ring, i))}
                      onClick={(event) => {
                        event.stopPropagation();
                        pick(i);
                      }}
                      data-lit={ring.at === i || undefined}
                      className={cn(
                        "absolute flex min-w-14 -translate-1/2 cursor-default flex-col items-center gap-1.5 rounded-xl py-2 text-xs leading-none font-medium whitespace-nowrap transition-[color,scale] duration-150 outline-none data-lit:text-background motion-safe:data-lit:scale-108 [&_svg]:size-5.5",
                        item.danger && "text-destructive data-lit:text-white",
                        item.disabled && "opacity-45 data-lit:text-current",
                      )}
                      style={{ left: `calc(50% + ${(Math.sin(angle) * far).toFixed(1)}px)`, top: `calc(50% + ${(-Math.cos(angle) * far).toFixed(1)}px)` }}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {/* The knob leans the way you go. */}
              <span
                aria-hidden
                className="absolute top-1/2 left-1/2 grid size-[21%] -translate-1/2 place-items-center rounded-full border bg-popover shadow-md transition-[translate,opacity,scale] duration-250 ease-[cubic-bezier(0.2,1.3,0.4,1)] group-data-gone/ring:scale-50 group-data-gone/ring:opacity-0 motion-reduce:transition-none"
                style={{ translate: `calc(-50% + ${(leanX * inner * 0.28).toFixed(1)}px) calc(-50% + ${(leanY * inner * 0.28).toFixed(1)}px)` }}
              >
                <XmarkIcon className={cn("size-5 text-muted-foreground transition-opacity", (!ring.stay || lit) && "opacity-0")} />
              </span>
              {ring.touch && lit && awake && <span className="absolute bottom-full left-1/2 mb-3 -translate-x-1/2 rounded-full bg-foreground px-4 py-2.5 text-sm leading-none font-medium whitespace-nowrap text-background">{lit.label}</span>}
            </div>
          )}
          {trail && (
            <div key={trail.key} aria-hidden className="absolute" style={{ left: trail.x, top: trail.y }}>
              <span className="absolute top-0 left-0 h-2 origin-left -translate-y-1/2 animate-[quick-flick-streak_700ms_cubic-bezier(0.2,0.8,0.3,1)_forwards] rounded-full bg-linear-to-r from-transparent to-foreground motion-reduce:hidden" style={{ width: trail.far, rotate: `${trail.angle - 90}deg` }} />
              <span
                className={cn("absolute flex -translate-1/2 animate-[quick-flick-name_900ms_ease-out_forwards] items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-sm leading-none font-medium whitespace-nowrap text-background shadow-lg [&_svg]:size-4.5", trail.item.danger && "bg-[#d3281d] text-white")}
                style={{ left: Math.sin((trail.angle * Math.PI) / 180) * (trail.far + 14), top: -Math.cos((trail.angle * Math.PI) / 180) * (trail.far + 14) }}
              >
                {trail.item.icon}
                {trail.item.label}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
