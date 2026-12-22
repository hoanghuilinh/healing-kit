"use client";

import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface StackDeckProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** One element per card. Each fills the card. */
  cards: React.ReactNode[];
  /** Names read out for each card, in the same order. */
  names?: string[];
  /** How far each card behind sticks out, in pixels. */
  spread?: number;
  /** How far the cards behind lean, in degrees. */
  lean?: number;
  /** Cards visible behind the first one. */
  depth?: number;
  /** Extra classes for every card, such as its shape. */
  cardClassName?: string;
}

/** A pile of cards you leaf through by throwing the top one. It lands at the bottom of the pile. */
export function StackDeck({ cards, names, spread = 14, lean = 4, depth = 3, className, cardClassName, ...props }: StackDeckProps) {
  const total = cards.length;
  const [front, setFront] = React.useState(0);
  const [out, setOut] = React.useState<{ card: number; side: number } | null>(null);
  const [drag, setDrag] = React.useState<{ x: number; y: number; grip: number } | null>(null);
  const hold = React.useRef({ x: 0, y: 0, time: 0 });
  const busy = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(busy.current), []);

  const turn = (step: 1 | -1, side = step) => {
    if (out || total < 2) return;
    // Forward: the top card leaves, then slips under. Back: the last card comes out, then lands on top.
    const card = step === 1 ? front : (front - 1 + total) % total;
    const swap = () => {
      setFront((n) => (n + step + total) % total);
      setOut(null);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
    setOut({ card, side });
    busy.current = setTimeout(swap, 240);
  };

  const release = (event: React.PointerEvent) => {
    if (!drag) return;
    const { time } = hold.current;
    const pace = Math.abs(drag.x) / Math.max(1, event.timeStamp - time);
    setDrag(null);
    if (Math.abs(drag.x) > 90 || (pace > 0.5 && Math.abs(drag.x) > 24)) turn(1, Math.sign(drag.x) as 1 | -1);
  };

  return (
    <div
      role="group"
      aria-roledescription="deck"
      aria-label="Cards"
      className={cn("w-full overflow-x-clip", className)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        turn(event.key === "ArrowRight" ? 1 : -1);
      }}
      {...props}
    >
      <div className={cn("relative mx-auto aspect-4/5 w-3/4 max-w-72", cardClassName)} style={{ marginBottom: spread * depth }}>
        {cards.map((card, i) => {
          const at = (i - front + total) % total;
          const top = at === 0;
          const thrown = out?.card === i;
          const shown = Math.min(at, depth + 1);
          const tilt = shown === 0 ? 0 : (i % 2 ? 1 : -1) * lean * (0.5 + shown * 0.35);
          const move = thrown
            ? `translate(${out.side * 82}%, -4%) rotate(${out.side * 14}deg)`
            : top && drag
              ? `translate(${drag.x}px, ${drag.y * 0.4}px) rotate(${(drag.x / 18) * drag.grip}deg)`
              : `translateY(${shown * spread}px) rotate(${tilt}deg) scale(${1 - shown * 0.045})`;
          return (
            <div
              key={i}
              aria-hidden={!top}
              inert={!top}
              onPointerDown={(event) => {
                if (!top || out || event.button) return;
                const box = event.currentTarget.getBoundingClientRect();
                hold.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
                event.currentTarget.setPointerCapture(event.pointerId);
                // Held by its lower half, a card tips the other way.
                setDrag({ x: 0, y: 0, grip: event.clientY > box.top + box.height / 2 ? -1 : 1 });
              }}
              onPointerMove={(event) => top && drag && setDrag({ ...drag, x: event.clientX - hold.current.x, y: event.clientY - hold.current.y })}
              onPointerUp={release}
              onPointerCancel={() => setDrag(null)}
              className={cn(
                "absolute inset-0 touch-pan-y overflow-hidden rounded-[inherit] bg-card text-card-foreground shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_10px_30px_-10px_rgb(0_0_0/0.35)] select-none *:size-full [&_img]:pointer-events-none",
                top && "cursor-grab active:cursor-grabbing",
                top && drag ? "" : "transition-[transform,opacity] duration-450 ease-[cubic-bezier(0.2,0.9,0.25,1.1)] motion-reduce:transition-none",
                thrown && "duration-240 ease-out",
                at > depth && !thrown && "opacity-0",
              )}
              style={{ transform: move, zIndex: thrown ? total + 1 : total - at }}
            >
              {card}
            </div>
          );
        })}
      </div>
      <div className="mt-8 flex items-center justify-center gap-3">
        <button type="button" aria-label="Previous card" onClick={() => turn(-1)} className="grid size-11 place-items-center rounded-full border outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
          <ArrowLeftIcon size={18} />
        </button>
        <p aria-live="polite" className="min-w-14 text-center text-sm text-muted-foreground tabular-nums">
          <span className="sr-only">{names?.[front]}, card </span>
          {front + 1} of {total}
        </p>
        <button type="button" aria-label="Next card" onClick={() => turn(1)} className="grid size-11 place-items-center rounded-full border outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
          <ArrowRightIcon size={18} />
        </button>
      </div>
    </div>
  );
}
