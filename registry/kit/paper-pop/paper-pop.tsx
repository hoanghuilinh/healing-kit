"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface PaperPopProps extends React.ComponentProps<"div"> {
  /** Raise this number to throw paper. It also throws on load when it starts above 0. */
  fire: number;
  /** CSS selector inside the frame that the paper comes from. Without it, paper comes from the last press, or the middle. */
  from?: string;
  /** Two or more hex colors. Each piece is a little darker on its back. */
  colors?: string[];
  /** Pieces in one throw. */
  count?: number;
  /** How hard it is thrown. */
  power?: number;
  /** Width of the throw, in degrees. */
  spread?: number;
  /** Seconds the paper lies on the floor before it fades. */
  rest?: number;
}

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  round: boolean;
  turn: number;
  spin: number;
  tilt: number;
  roll: number;
  /** Pieces fall at their own pace and sway in their own rhythm. */
  weight: number;
  front: string;
  back: string;
  floor: number;
  landed: number;
}

const DEFAULT_COLORS = ["#ef5b3c", "#f7b32b", "#2f7f79", "#f4a9b8", "#3556a8"];

/** Cut paper thrown in the air. It flutters down, lands on the bottom edge and lies there for a moment. */
export function PaperPop({ fire, from, colors = DEFAULT_COLORS, count = 70, power = 1, spread = 70, rest = 1.6, className, children, onPointerDown, ref, ...props }: PaperPopProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const press = React.useRef<[number, number] | null>(null);
  const thrower = React.useRef<ReturnType<typeof createPaper>>(null);
  const palette = colors.join(",");

  // Only a higher number throws. Changing a setting does not.
  const thrown = React.useRef(0);

  React.useEffect(() => {
    thrower.current = createPaper(root.current!);
    return () => {
      thrower.current?.destroy();
      thrown.current = 0;
    };
  }, []);

  React.useEffect(() => {
    const node = root.current!;
    if (fire <= thrown.current) {
      thrown.current = fire;
      return;
    }
    thrown.current = fire;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = node.getBoundingClientRect();
    const source = from && node.querySelector(from)?.getBoundingClientRect();
    const [x, y] = source ? [source.left + source.width / 2 - box.left, source.top + source.height / 2 - box.top] : (press.current ?? [box.width / 2, box.height * 0.6]);
    thrower.current?.throw({ x, y, colors: palette.split(","), count, power, spread, rest });
  }, [fire, from, palette, count, power, spread, rest]);

  return (
    <div
      ref={root}
      className={cn("relative isolate overflow-hidden", className)}
      onPointerDown={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        press.current = [event.clientX - box.left, event.clientY - box.top];
        onPointerDown?.(event);
      }}
      {...props}
    >
      {children}
    </div>
  );
}

function createPaper(host: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:10";
  const pen = canvas.getContext("2d")!;
  let pieces: Piece[] = [];
  let frame = 0;
  let last = 0;
  let stay = 1.6;

  const tick = (now: number) => {
    // Small steps, so paper falls the same way and just as fast on a slow screen.
    const past = Math.min((now - last) / 1000, 0.5);
    const steps = Math.ceil(past / 0.016);
    const dt = past / steps;
    last = now;
    const scale = canvas.width / canvas.clientWidth || 1;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    pieces = pieces.filter((piece) => piece.landed < stay + 0.6);
    for (const piece of pieces) {
      for (let i = 0; i < steps; i++) {
        if (piece.y < piece.floor || piece.vy < 0) {
          // Paper is light: air stops the throw quickly, then it glides from side to side.
          const drag = Math.exp(-3.1 * dt);
          piece.vx = piece.vx * drag + Math.sin(piece.tilt * 0.6) * 95 * dt;
          piece.vy = piece.vy * drag + 620 * piece.weight * dt;
          piece.x += piece.vx * dt;
          piece.y += piece.vy * dt;
          piece.tilt += piece.roll * dt;
          piece.turn += piece.spin * dt;
        } else {
          piece.y = piece.floor;
          piece.landed += dt;
          // Settles nearly flat, seen from the side.
          piece.tilt += (Math.round((piece.tilt - 1.25) / Math.PI) * Math.PI + 1.25 - piece.tilt) * Math.min(1, dt * 10);
          piece.turn += (Math.round(piece.turn / Math.PI) * Math.PI - piece.turn) * Math.min(1, dt * 10);
        }
      }
      const flat = Math.cos(piece.tilt);
      pen.save();
      pen.globalAlpha = Math.min(1, Math.max(0, (stay + 0.6 - piece.landed) / 0.6));
      pen.translate(piece.x, piece.y);
      pen.rotate(piece.turn);
      pen.scale(1, Math.max(0.12, Math.abs(flat)));
      pen.fillStyle = flat > 0 ? piece.front : piece.back;
      pen.beginPath();
      if (piece.round) pen.arc(0, 0, piece.width / 2, 0, Math.PI);
      else pen.rect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
      pen.fill();
      pen.restore();
    }
    if (pieces.length) frame = requestAnimationFrame(tick);
    else {
      frame = 0;
      canvas.remove();
    }
  };

  return {
    throw({ x, y, colors, count, power, spread, rest }: { x: number; y: number; colors: string[]; count: number; power: number; spread: number; rest: number }) {
      if (!canvas.isConnected) host.append(canvas);
      const dpr = Math.min(window.devicePixelRatio, 2);
      const [width, height] = [host.clientWidth, host.clientHeight];
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      stay = rest;
      // Taller frames get a harder throw, so the paper always uses the room.
      const force = Math.sqrt(Math.min(height, 900)) * 62 * power;
      for (let i = 0; i < count; i++) {
        const angle = ((Math.random() + Math.random() - 1) * spread * Math.PI) / 180;
        const speed = force * (0.35 + Math.random() * 0.75);
        const strip = Math.random() < 0.55;
        const size = 6 + Math.random() * 6;
        const front = colors[i % colors.length];
        pieces.push({
          x,
          y,
          vx: Math.sin(angle) * speed,
          vy: -Math.cos(angle) * speed,
          width: size * (strip ? 1.7 : 1.1),
          height: size * (strip ? 0.75 : 1.1),
          round: !strip && Math.random() < 0.4,
          turn: Math.random() * 6,
          spin: (Math.random() - 0.5) * 7,
          tilt: Math.random() * 6,
          roll: 5 + Math.random() * 9,
          weight: 0.55 + Math.random() * 0.6,
          front,
          back: darker(front),
          floor: height - 2 - Math.random() * 7,
          landed: 0,
        });
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    destroy() {
      cancelAnimationFrame(frame);
      frame = 0;
      pieces = [];
      canvas.remove();
    },
  };
}

function darker(hex: string) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.replace(/./g, "$&$&") : value;
  return `rgb(${[0, 2, 4].map((at) => Math.round(parseInt(full.slice(at, at + 2), 16) * 0.74)).join(" ")})`;
}
