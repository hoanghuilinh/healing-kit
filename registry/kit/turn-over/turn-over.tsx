"use client";

import * as React from "react";
import { FlipHorizontalIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface TurnOverProps extends Omit<React.ComponentProps<"div">, "children"> {
  front: React.ReactNode;
  back: React.ReactNode;
  turned?: boolean;
  defaultTurned?: boolean;
  onTurn?: (turned: boolean) => void;
  /** Name of the button that turns the card. */
  label?: string;
  /** How springy the card is, from 0 to 1. */
  bounce?: number;
  /** Strength of the light that crosses the card as it turns. */
  shine?: number;
}

/** A card with two sides. Turn it by hand: it follows the finger, keeps its speed and lands flat. */
export function TurnOver({ ref, front, back, turned: controlled, defaultTurned = false, onTurn, label = "Turn over", bounce = 0.35, shine = 0.5, className, ...props }: TurnOverProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const card = React.useRef<HTMLDivElement>(null);
  const [inner, setInner] = React.useState(defaultTurned);
  const turned = controlled ?? inner;
  // Degrees, free to run past a full turn. Every odd half turn shows the back.
  const body = React.useRef({ angle: defaultTurned ? 180 : 0, speed: 0, goal: defaultTurned ? 180 : 0, frame: 0 });
  const grab = React.useRef<{ x: number; from: number; at: number; last: number; moved: boolean } | null>(null);

  const draw = () => {
    const { angle } = body.current;
    const node = card.current;
    if (!node) return;
    node.style.setProperty("--angle", `${angle}deg`);
    // The light sits in the middle of the card halfway through a turn, and off its edge when flat.
    node.style.setProperty("--light", String(Math.sin((angle * Math.PI) / 180)));
  };
  const spring = React.useEffectEvent(() => {
    const it = body.current;
    cancelAnimationFrame(it.frame);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      it.angle = it.goal;
      it.speed = 0;
      return draw();
    }
    let last = performance.now();
    const step = (now: number) => {
      const time = Math.min(500, Math.max(0, now - last)) / 1000;
      last = now;
      // Small steps keep the spring steady, however long the screen took.
      const steps = Math.ceil(time / 0.008);
      for (let i = 0; i < steps; i++) {
        it.speed += ((it.goal - it.angle) * 90 - it.speed * (19 - 12 * bounce)) * (time / steps);
        it.angle += it.speed * (time / steps);
      }
      if (Math.abs(it.goal - it.angle) < 0.05 && Math.abs(it.speed) < 0.5) {
        it.angle = it.goal;
        it.speed = 0;
        return draw();
      }
      draw();
      it.frame = requestAnimationFrame(step);
    };
    it.frame = requestAnimationFrame(step);
  });
  const shows = (angle: number) => Math.abs(Math.round(angle / 180)) % 2 === 1;

  React.useEffect(() => {
    const it = body.current;
    if (shows(it.goal) !== turned) {
      it.goal += 180;
      spring();
    }
  }, [turned]);
  React.useEffect(() => {
    const it = body.current;
    return () => cancelAnimationFrame(it.frame);
  }, []);

  const land = (goal: number) => {
    const next = shows(goal);
    body.current.goal = goal;
    spring();
    if (next === turned) return;
    setInner(next);
    onTurn?.(next);
  };
  const drop = () => {
    const was = grab.current;
    grab.current = null;
    if (!was?.moved) return;
    const it = body.current;
    // Land where the throw would carry it, one side further at most.
    const here = Math.round(was.from / 180) * 180;
    const aim = Math.round((it.angle + it.speed * 0.22) / 180) * 180;
    land(Math.min(here + 180, Math.max(here - 180, aim)));
  };

  const side = "[grid-area:1/1] relative overflow-hidden rounded-2xl border bg-card text-card-foreground backface-hidden";
  const light = <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-[200%] bg-[linear-gradient(105deg,transparent_38%,white_50%,transparent_62%)]" style={{ opacity: `calc(${shine} * max(var(--light), -1 * var(--light)))`, transform: "translateX(calc(var(--light) * 24% - 12%))" }} />;
  return (
    <div ref={root} className={cn("relative w-full max-w-md perspective-[75rem]", className)} {...props}>
      <div
        ref={card}
        className="grid cursor-grab touch-pan-y transform-3d select-none active:cursor-grabbing"
        style={{ "--angle": defaultTurned ? "180deg" : "0deg", "--light": 0, transform: "rotateY(var(--angle))" } as React.CSSProperties}
        onPointerDown={(event) => {
          if (event.button !== 0 || (event.target as Element).closest("a,button,input,select,textarea")) return;
          grab.current = { x: event.clientX, from: body.current.angle, at: event.clientX, last: event.timeStamp, moved: false };
        }}
        onPointerMove={(event) => {
          const was = grab.current;
          if (!was) return;
          const by = event.clientX - was.x;
          if (!was.moved) {
            if (Math.abs(by) < 6) return;
            was.moved = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            cancelAnimationFrame(body.current.frame);
          }
          const it = body.current;
          const next = was.from + (by / root.current!.offsetWidth) * 180;
          const time = Math.max(1, event.timeStamp - was.last) / 1000;
          // Recent movement counts most, so holding still before letting go means no throw.
          const keep = Math.exp(-time / 0.03);
          it.speed = it.speed * keep + ((next - it.angle) / time) * (1 - keep);
          it.angle = next;
          was.last = event.timeStamp;
          draw();
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        <div inert={turned} className={cn(side, "shadow-xl shadow-black/10")}>
          {front}
          {light}
        </div>
        <div inert={!turned} className={cn(side, "rotate-y-180 shadow-xl shadow-black/10")}>
          {back}
          {light}
        </div>
      </div>
      <button
        type="button"
        aria-pressed={turned}
        onClick={() => land(body.current.goal + 180)}
        className="mx-auto mt-4 flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <FlipHorizontalIcon size={18} />
        {label}
      </button>
    </div>
  );
}
