"use client";

import * as React from "react";
import { UndoIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SignedHereProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  label?: string;
  /** Color of the ink. Follows the text color when left out. */
  ink?: string;
  /** Width of the nib. */
  nib?: number;
  /** How much a fast stroke thins out. 0 draws one even line. */
  flow?: number;
  /** Lets people type their name instead. Keep it on: not everybody can draw one. */
  typing?: boolean;
  /** Gets the signature as an SVG file in text, or null when it is empty. */
  onValueChange?: (svg: string | null) => void;
  /** Sends the SVG along with your form under this name. */
  name?: string;
}

type Spot = { x: number; y: number; w: number };
const WIDE = 900;
const TALL = 300;
const SCRIPT = '"Snell Roundhand", "Segoe Script", "Apple Chancery", "Bradley Hand", "URW Chancery L", cursive';

const n = (value: number) => value.toFixed(1);

/** The outline of one stroke: down the left side of the line, round the tip, and back up the right. */
function outline(spots: Spot[]) {
  const [first] = spots;
  const last = spots[spots.length - 1];
  if (spots.length < 3 || Math.hypot(last.x - first.x, last.y - first.y) + spots.length < 5) {
    const r = first.w * 0.75;
    return `M${n(first.x - r)} ${n(first.y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`;
  }
  const left: number[][] = [];
  const right: number[][] = [];
  spots.forEach((spot, i) => {
    const a = spots[Math.max(0, i - 1)];
    const b = spots[Math.min(spots.length - 1, i + 1)];
    const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // It starts and ends on a point.
    const w = (spot.w / 2) * Math.min(1, (i + 0.6) / 4, (spots.length - i - 0.4) / 4);
    const [x, y] = [(-(b.y - a.y) / far) * w, ((b.x - a.x) / far) * w];
    left.push([spot.x + x, spot.y + y]);
    right.push([spot.x - x, spot.y - y]);
  });
  const ring = [...left, ...right.reverse()];
  const half = (i: number) => {
    const [a, b] = [ring[i % ring.length], ring[(i + 1) % ring.length]];
    return `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
  };
  return `M${half(ring.length - 1)}${ring.map(([x, y], i) => `Q${n(x)} ${n(y)} ${half(i)}`).join("")}Z`;
}

/** A line to sign on, with ink that thins as you speed up and dries a moment later. Or type your name. */
export function SignedHere({ label = "Sign here", ink = "currentColor", nib = 9, flow = 0.65, typing = true, onValueChange, name, className, ...props }: SignedHereProps) {
  const id = React.useId();
  const [strokes, setStrokes] = React.useState<string[]>([]);
  const [typed, setTyped] = React.useState<string | null>(null);
  const wet = React.useRef<SVGPathElement>(null);
  const hand = React.useRef<{ spots: Spot[]; speed: number; time: number; id: number } | null>(null);

  const write = (paths: string[], text: string | null) => {
    const safe = text?.replace(/[<>&"]/g, (sign) => `&#${sign.charCodeAt(0)};`).trim();
    const inside = text === null ? paths.map((path) => `<path d="${path}"/>`).join("") : safe && `<text x="40" y="190" font-size="110" font-family='${SCRIPT}'>${safe}</text>`;
    return inside ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" fill="${ink === "currentColor" ? "#000" : ink}">${inside}</svg>` : null;
  };
  const keep = (paths: string[], text: string | null) => {
    setStrokes(paths);
    setTyped(text);
    onValueChange?.(write(paths, text));
  };

  const add = (event: PointerEvent, pad: Element) => {
    const h = hand.current!;
    const box = pad.getBoundingClientRect();
    for (const one of event.getCoalescedEvents?.().length ? event.getCoalescedEvents() : [event]) {
      const x = ((one.clientX - box.left) / box.width) * WIDE;
      const y = ((one.clientY - box.top) / box.height) * TALL;
      const before = h.spots.at(-1);
      const far = before ? Math.hypot(x - before.x, y - before.y) : 0;
      if (before && far < 2) continue;
      const pace = far / Math.max(1, one.timeStamp - h.time);
      h.time = one.timeStamp;
      h.speed += (pace - h.speed) * 0.3;
      // A real pen knows how hard it is pressed. For a finger or a mouse, speed stands in.
      const press = one.pointerType === "pen" && one.pressure ? 0.4 + one.pressure * 1.1 : 1.15 - flow * Math.min(1, h.speed / 3.2);
      const w = nib * press;
      h.spots.push({ x, y, w: before ? before.w + (w - before.w) * 0.4 : w });
    }
    wet.current!.setAttribute("d", outline(h.spots));
  };
  const lift = () => {
    if (!hand.current) return;
    const path = outline(hand.current.spots);
    hand.current = null;
    wet.current!.setAttribute("d", "");
    keep([...strokes, path], null);
  };

  const empty = typed === null ? !strokes.length : !typed.trim();
  const quiet = "h-11 rounded-full px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50";
  return (
    <div role="group" aria-labelledby={`${id}label`} className={cn("w-full max-w-lg", className)} {...props}>
      <div className="flex min-h-11 items-center justify-between gap-2">
        <span id={`${id}label`} className="text-sm font-medium">
          {label}
        </span>
        <span className="-mr-2 flex">
          {typed === null && !!strokes.length && (
            <>
              <button type="button" aria-label="Undo the last stroke" onClick={() => keep(strokes.slice(0, -1), null)} className={cn(quiet, "grid w-11 place-items-center px-0")}>
                <UndoIcon size={18} />
              </button>
              <button type="button" onClick={() => keep([], null)} className={quiet}>
                Start over
              </button>
            </>
          )}
          {typing && (typed !== null || !strokes.length) && (
            <button type="button" onClick={() => keep([], typed === null ? "" : null)} className={quiet}>
              {typed === null ? "Type it instead" : "Draw it instead"}
            </button>
          )}
        </span>
      </div>

      <div className="relative aspect-3/1 overflow-hidden rounded-2xl border border-input bg-background has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50">
        <span aria-hidden className="absolute inset-x-[5%] bottom-[24%] border-b-2 border-dotted border-foreground/30" />
        {typed === null ? (
          <svg
            viewBox={`0 0 ${WIDE} ${TALL}`}
            role="img"
            aria-label={empty ? "Empty. Draw your name with a pointer." : "Your drawn signature"}
            className="absolute inset-0 size-full cursor-crosshair touch-none"
            style={{ color: ink }}
            onPointerDown={(event) => {
              if (event.button !== 0 || hand.current) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              hand.current = { spots: [], speed: 0, time: event.timeStamp, id: event.pointerId };
              add(event.nativeEvent, event.currentTarget);
            }}
            onPointerMove={(event) => {
              if (hand.current?.id === event.pointerId) add(event.nativeEvent, event.currentTarget);
            }}
            onPointerUp={lift}
            onPointerCancel={lift}
          >
            {strokes.map((path, i) => (
              // Wet ink is a little lighter, and dries once the pen is up.
              <path key={i} d={path} fill="currentColor" className="transition-opacity duration-1200 ease-out motion-reduce:transition-none starting:opacity-65" />
            ))}
            <path ref={wet} fill="currentColor" className="opacity-65" />
          </svg>
        ) : (
          <input
            autoFocus
            aria-label="Type your full name"
            placeholder="Your full name"
            value={typed}
            maxLength={40}
            autoComplete="name"
            onChange={(event) => keep([], event.target.value)}
            className="absolute inset-0 size-full bg-transparent px-[5%] pb-[3%] text-[clamp(1.75rem,9vw,3.4rem)] outline-none placeholder:font-sans placeholder:text-xl placeholder:text-muted-foreground"
            style={{ fontFamily: SCRIPT, color: ink === "currentColor" ? undefined : ink }}
          />
        )}
      </div>
      {name && <input type="hidden" name={name} value={write(strokes, typed) ?? ""} />}
    </div>
  );
}
