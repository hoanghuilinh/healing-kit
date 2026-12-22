"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface LampCard {
  title: string;
  text: string;
  icon?: React.ReactNode;
  href?: string;
}

export interface LampLitProps extends Omit<React.ComponentProps<"ul">, "children"> {
  cards: LampCard[];
  /** Color of the light. */
  color?: string;
  /** How far it reaches, in pixels. */
  reach?: number;
  /** How much of the light falls inside the cards, from 0 to 1. */
  spill?: number;
}

/** Cards that share one lamp. It follows the pointer and lights every edge it comes near, across the gaps too. */
export function LampLit({ ref, cards, color = "#ff8a3d", reach = 320, spill = 0.16, className, style, ...props }: LampLitProps) {
  const root = React.useRef<HTMLUListElement>(null);
  React.useImperativeHandle(ref, () => root.current!);

  React.useEffect(() => {
    const host = root.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    // With nobody near, the lamp hangs over the top edge.
    const home = () => ({ x: host.clientWidth * 0.3, y: 0 });
    let at = home();
    let goal: { x: number; y: number } | null = null;
    let frame = 0;
    let last = 0;
    const paint = () => {
      const lights = Array.from(host.children, (card) => [card, at.x - (card as HTMLElement).offsetLeft, at.y - (card as HTMLElement).offsetTop] as const);
      for (const [card, x, y] of lights) {
        (card as HTMLElement).style.setProperty("--x", `${x.toFixed(1)}px`);
        (card as HTMLElement).style.setProperty("--y", `${y.toFixed(1)}px`);
      }
    };
    const step = (now: number) => {
      const to = goal ?? home();
      const by = calm.matches ? 1 : 1 - Math.exp(-Math.min(1000, now - last) / (goal ? 70 : 320));
      last = now;
      at = { x: at.x + (to.x - at.x) * by, y: at.y + (to.y - at.y) * by };
      paint();
      frame = Math.hypot(to.x - at.x, to.y - at.y) > 0.5 ? requestAnimationFrame(step) : 0;
    };
    const go = (next: typeof goal) => {
      goal = next;
      if (frame) return;
      last = performance.now() - 16;
      frame = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      go({ x: event.clientX - box.left, y: event.clientY - box.top });
    };
    const leave = () => go(null);
    const focus = (event: FocusEvent) => {
      const card = (event.target as Element).closest("li");
      if (card && (event.target as Element).matches(":focus-visible")) go({ x: card.offsetLeft + card.clientWidth / 2, y: card.offsetTop });
    };
    const resize = new ResizeObserver(() => {
      if (!goal) at = home();
      paint();
    });
    resize.observe(host);
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    host.addEventListener("focusin", focus);
    host.addEventListener("focusout", leave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("focusin", focus);
      host.removeEventListener("focusout", leave);
    };
  }, []);

  const light = (part: string, size: string) => `radial-gradient(circle ${size} at var(--x, 40%) var(--y, 0px), ${part}, transparent)`;

  return (
    <ul ref={root} className={cn("relative grid gap-3 sm:grid-cols-2 lg:grid-cols-3", className)} style={style} {...props}>
      {cards.map((card) => (
        // The card is the light, and its face covers all of it but one pixel of edge.
        <li key={card.title} className="group/lamp relative rounded-2xl bg-border p-px" style={{ backgroundImage: light(color, "var(--reach)"), "--reach": `${reach}px` } as React.CSSProperties}>
          <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(var(--radius-2xl)-1px)] bg-card p-6 text-card-foreground">
            <span aria-hidden className="absolute inset-0" style={{ backgroundImage: light(`color-mix(in oklab, ${color} ${spill * 100}%, transparent)`, "calc(var(--reach) * 1.1)") }} />
            {card.icon && <span className="relative mb-10 text-foreground [&_svg]:size-6">{card.icon}</span>}
            <h3 className="relative text-lg font-semibold tracking-tight">
              {card.href ? (
                <a href={card.href} className="outline-none after:absolute after:-inset-x-6 after:-top-24 after:-bottom-40 group-has-focus-visible/lamp:underline group-has-focus-visible/lamp:underline-offset-4 hover:underline hover:underline-offset-4">
                  {card.title}
                </a>
              ) : (
                card.title
              )}
            </h3>
            <p className="relative mt-1.5 leading-relaxed text-pretty text-muted-foreground pointer-events-none">{card.text}</p>
          </div>
          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-ring group-has-focus-visible/lamp:ring-3" />
        </li>
      ))}
    </ul>
  );
}
