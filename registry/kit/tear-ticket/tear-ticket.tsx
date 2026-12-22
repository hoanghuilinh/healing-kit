"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface TearTicketProps extends Omit<React.ComponentProps<"div">, "children"> {
  children?: React.ReactNode;
  /** The part that comes off. Say here what tearing does. */
  stub: React.ReactNode;
  /** Takes the place of the stub once it is gone. */
  after?: React.ReactNode;
  torn?: boolean;
  onTear?: () => void;
  /** How far to pull before it rips, in pixels. */
  pull?: number;
  /** Size of the holes along the tear line, in pixels. */
  hole?: number;
  /** Classes for the paper, such as its color. */
  paperClassName?: string;
}

/** A ticket with a stub you pull off, by hand or with one press. Use it to check in, claim or redeem. */
export function TearTicket({ children, stub, after, torn, onTear, pull = 90, hole = 5, className, paperClassName, ...props }: TearTicketProps) {
  const [inner, setInner] = React.useState(false);
  const off = torn ?? inner;
  const [drag, setDrag] = React.useState<{ x: number; y: number } | null>(null);
  const [side, setSide] = React.useState(1);
  const start = React.useRef({ x: 0, y: 0, moved: false });

  const rip = () => {
    if (off) return;
    setInner(true);
    setDrag(null);
    onTear?.();
  };

  // Half a hole on each side of the line, and a bigger bite at both ends.
  const edge = (at: "top" | "bottom") => {
    const y = at === "top" ? "0" : "100%";
    const bite = hole * 2.4;
    const mask = [
      `radial-gradient(circle at 50% ${y}, #0000 ${hole / 2}px, #000 ${hole / 2 + 0.5}px) 50% 0 / ${hole * 2.4}px 100% repeat-x`,
      `radial-gradient(circle at 0 ${y}, #0000 ${bite}px, #000 ${bite + 0.5}px) 0 0 / 51% 100% no-repeat`,
      `radial-gradient(circle at 100% ${y}, #0000 ${bite}px, #000 ${bite + 0.5}px) 100% 0 / 51% 100% no-repeat`,
    ];
    return { mask: `${mask[0]}, ${mask[1]}, ${mask[2]}`, maskComposite: "intersect, add" };
  };
  const paper = cn("bg-card text-card-foreground", paperClassName);
  const strain = drag ? Math.min(1, Math.hypot(drag.x, drag.y) / pull) : 0;

  return (
    <div className={cn("w-full max-w-sm drop-shadow-[0_14px_24px_rgb(0_0_0/0.18)]", className)} {...props}>
      <div className={cn("relative overflow-hidden rounded-t-3xl", paper)} style={edge("bottom")}>
        {children}
      </div>
      <div className="relative">
        {after && (
          <div inert={!off} className={cn("absolute inset-0 grid place-items-center text-center transition-opacity duration-400 motion-reduce:transition-none", off ? "delay-200" : "opacity-0")}>
            {after}
          </div>
        )}
        <button
          type="button"
          disabled={off}
          onClick={(event) => (event.detail === 0 || !start.current.moved) && rip()}
          onPointerDown={(event) => {
            if (event.button) return;
            const box = event.currentTarget.getBoundingClientRect();
            start.current = { x: event.clientX, y: event.clientY, moved: false };
            setSide(event.clientX < box.left + box.width / 2 ? 1 : -1);
            event.currentTarget.setPointerCapture(event.pointerId);
            setDrag({ x: 0, y: 0 });
          }}
          onPointerMove={(event) => {
            if (!drag) return;
            const next = { x: event.clientX - start.current.x, y: event.clientY - start.current.y };
            if (Math.hypot(next.x, next.y) > 6) start.current.moved = true;
            if (Math.hypot(next.x, next.y) > pull) rip();
            else setDrag(next);
          }}
          onPointerUp={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
          onKeyDown={() => (start.current.moved = false)}
          className={cn(
            "relative block w-full cursor-grab touch-none rounded-b-3xl text-left outline-none select-none active:cursor-grabbing focus-visible:underline",
            paper,
            off && "pointer-events-none",
            !drag && "transition-[transform,opacity] ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none",
            off ? "duration-600 ease-in" : "duration-350",
          )}
          style={{
            ...edge("top"),
            // Paper hangs on by the corner you are not pulling.
            transformOrigin: side === 1 ? "100% 0" : "0 0",
            transform: off
              ? `translateY(38%) rotate(${side * -9}deg)`
              : drag
                ? `translate(${drag.x * 0.06}px, ${Math.max(0, drag.y) * 0.08}px) rotate(${-side * strain * 5}deg)`
                : undefined,
            opacity: off ? 0 : 1,
          }}
        >
          {stub}
        </button>
      </div>
    </div>
  );
}
