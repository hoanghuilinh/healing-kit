"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface OpenHandCard {
  id: string;
  /** Name of the card, for screen readers and for `onPick`. */
  label: string;
  face: React.ReactNode;
}

export interface OpenHandProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What is being picked. */
  label: string;
  cards: OpenHandCard[];
  picked?: string | null;
  defaultPicked?: string | null;
  /** Gets the card, or null when it goes back into the hand. */
  onPick?: (id: string | null) => void;
  /** Degrees between two cards. */
  spread?: number;
  /** Width of a card, in pixels. Gets smaller when there is no room. */
  size?: number;
}

/** Cards held in a hand. Run along them to look, and pull one out to pick it. */
export function OpenHand({ ref, label, cards, picked: controlled, defaultPicked = null, onPick, spread = 11, size = 200, className, style, ...props }: OpenHandProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [inner, setInner] = React.useState(defaultPicked);
  const picked = controlled === undefined ? inner : controlled;
  const [near, setNear] = React.useState<number | null>(null);
  const [focus, setFocus] = React.useState(0);
  const [dealt, setDealt] = React.useState(false);
  const slide = React.useRef(false);
  const press = React.useRef<number | null>(null);
  const calm = React.useRef(Infinity);
  const count = cards.length;
  // The share of the room one card may take, so the whole fan fits.
  const share = 1 / (1.35 + 4.8 * Math.sin((Math.min(80, ((count - 1) / 2) * spread) * Math.PI) / 180));

  // The hand opens when it comes into view.
  React.useEffect(() => {
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setDealt(true);
        calm.current = performance.now() + 350 + count * 18;
        watch.disconnect();
      },
      { threshold: 0.4 },
    );
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, [count]);

  const pick = (i: number) => {
    const next = cards[i].id === picked ? null : cards[i].id;
    setInner(next);
    setNear(null);
    onPick?.(next);
  };
  /** The card under the pointer, judged by where it rests, so a lifted card never flickers. */
  const under = (x: number) => {
    const box = root.current!.getBoundingClientRect();
    const wide = box.width;
    const card = Math.min(size, wide * share);
    const from = (x - box.left - wide / 2) / (card * 2.4);
    const at = Math.round((Math.asin(Math.max(-1, Math.min(1, from))) * 180) / Math.PI / spread + (count - 1) / 2);
    return Math.max(0, Math.min(count - 1, at));
  };
  /** The card a press is meant for. The one that is out covers the others, so a press there is always its own. */
  const aimed = (event: React.MouseEvent, byHand: boolean) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>("button[data-card]");
    if (!card) return null;
    // While the hand is still opening nothing is where it will rest, so take what is really there.
    const early = performance.now() < calm.current;
    return card.ariaPressed === "true" || early || !byHand ? Number(card.dataset.card) : under(event.clientX);
  };

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={cn("@container relative w-full touch-pan-y select-none", className)}
      style={style}
      onPointerMove={(event) => {
        if (event.pointerType === "mouse" || slide.current) {
          const inside = (event.target as HTMLElement).closest("button[data-card]");
          if (inside?.ariaPressed === "true" && !slide.current) setNear(null);
          else if (inside || slide.current) setNear(under(event.clientX));
        }
      }}
      onPointerDown={(event) => {
        press.current = aimed(event, true);
        if (event.pointerType === "mouse") return;
        slide.current = true;
        setNear(under(event.clientX));
      }}
      onPointerUp={() => (slide.current = false)}
      onPointerCancel={() => {
        slide.current = false;
        setNear(null);
      }}
      // Caught here and not on the cards: a card can slide away from under the pointer between press and release.
      onClick={(event) => {
        const at = event.detail === 0 ? aimed(event, false) : press.current;
        press.current = null;
        if (at !== null) pick(at);
      }}
      onPointerLeave={() => {
        slide.current = false;
        setNear(null);
      }}
      onKeyDown={(event) => {
        const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        const to = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : by ? (focus + by + count) % count : null;
        if (to === null) return;
        event.preventDefault();
        setFocus(to);
        root.current!.querySelectorAll<HTMLElement>("button[data-card]")[to].focus();
      }}
      {...props}
    >
      <div className="relative mx-auto h-[calc(var(--card)*2.3)] w-(--card)" style={{ "--card": `min(${size}px, ${(share * 100).toFixed(2)}cqw)` } as React.CSSProperties}>
        {cards.map((card, i) => {
          const out = card.id === picked;
          const up = near === i && !out;
          const angle = dealt ? (i - (count - 1) / 2) * spread : 0;
          const turn = (angle * Math.PI) / 180;
          // The others make a little room.
          const aside = near === null || up || out ? 0 : Math.sign(i - near) * Math.max(0, 0.16 - 0.05 * (Math.abs(i - near) - 1));
          const lift = up ? 0.16 : 0;
          const x = Math.sin(turn) * (2.4 + lift) + aside;
          // While one is out, the hand comes down to show it.
          const y = (1 - Math.cos(turn)) * 2.4 - Math.cos(turn) * lift + (picked ? 0.3 : 0);
          return (
            <button
              key={card.id}
              data-card={i}
              type="button"
              aria-pressed={out}
              aria-label={card.label}
              tabIndex={focus === i ? 0 : -1}
              onFocus={(event) => {
                setFocus(i);
                if (event.target.matches(":focus-visible")) setNear(i);
              }}
              onBlur={() => setNear(null)}
              className={cn(
                "absolute bottom-[calc(var(--card)*0.52)] left-0 aspect-[5/7] w-full cursor-pointer rounded-[calc(var(--card)*0.08)] bg-card text-card-foreground shadow-[0_1px_2px_#0003,0_8px_24px_-8px_#0006] transition-[transform,box-shadow] duration-350 ease-[cubic-bezier(0.25,1.25,0.4,1)] outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring motion-reduce:transition-none",
                (up || out) && "shadow-[0_2px_4px_#0003,0_24px_40px_-12px_#0008]",
              )}
              style={{
                zIndex: out ? count + 1 : i + 1,
                transitionDelay: near === null && !picked ? `${i * 18}ms` : undefined,
                transform: out ? "translateY(calc(var(--card) * -0.3)) scale(1.06)" : `translate(calc(var(--card) * ${x.toFixed(4)}), calc(var(--card) * ${y.toFixed(4)})) rotate(${(up ? angle * 0.6 : angle).toFixed(2)}deg)`,
              }}
            >
              <span className="absolute inset-0 overflow-hidden rounded-[inherit]">{card.face}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
