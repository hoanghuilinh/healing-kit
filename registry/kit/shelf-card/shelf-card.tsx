"use client";

import * as React from "react";
import { MinusIcon, PlusIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ShelfView {
  src: string;
  /** What this picture shows. Read out while going through the pictures. */
  alt: string;
  /** Point of the picture to keep in view, such as "60% 40%". */
  position?: string;
  /** Closer than the whole picture. With `position` it turns one photo into a detail. */
  zoom?: number;
}

export interface ShelfCardProps extends Omit<React.ComponentProps<"article">, "children"> {
  name: string;
  price: string;
  href: string;
  views: ShelfView[];
  /** One short line under the name. */
  note?: string;
  /** How many are in the bag. */
  count?: number;
  defaultCount?: number;
  onCountChange?: (count: number) => void;
  /** The most one person can take. */
  max?: number;
  addLabel?: string;
}

/** A product to pick up. Move across the picture to look around it, and the button becomes a counter once it is in the bag. */
export function ShelfCard({ name, price, href, views, note, count: controlled, defaultCount = 0, onCountChange, max = 9, addLabel = "Add to bag", className, ...props }: ShelfCardProps) {
  const [own, setOwn] = React.useState(defaultCount);
  const [at, setAt] = React.useState(0);
  const count = controlled ?? own;
  const swipe = React.useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const last = views.length - 1;
  const clamp = (index: number) => Math.max(0, Math.min(last, index));

  const change = (next: number, focus?: "add" | "more") => {
    setOwn(next);
    onCountChange?.(next);
    // The button that was pressed is gone, so focus goes to the one in its place.
    if (focus) requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(`[data-${focus}]`)?.focus());
  };
  const round = "grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-foreground/8 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-90 disabled:opacity-35 motion-reduce:active:scale-100";

  return (
    <article className={cn("relative w-full", className)} {...props}>
      <div
        className="relative aspect-[4/5] touch-pan-y overflow-hidden rounded-2xl bg-muted"
        onPointerMove={(event) => {
          const { left, width } = event.currentTarget.getBoundingClientRect();
          if (event.pointerType === "mouse") setAt(clamp(Math.floor(((event.clientX - left) / width) * views.length)));
          else if (swipe.current) {
            const steps = Math.round((swipe.current.x - event.clientX) / Math.min(90, width / 3));
            if (steps) swipe.current.moved = true;
            setAt(clamp(swipe.current.from + steps));
          }
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") swipe.current = { x: event.clientX, from: at, moved: false };
        }}
        onPointerCancel={() => (swipe.current = null)}
        onPointerLeave={(event) => event.pointerType === "mouse" && setAt(0)}
        onClickCapture={(event) => {
          // A swipe is for looking, not for opening.
          if (swipe.current?.moved) event.preventDefault();
          swipe.current = null;
        }}
      >
        {views.map((view, i) => (
          <img
            key={i}
            src={view.src}
            alt=""
            draggable={false}
            className={cn("absolute inset-0 size-full object-cover select-none", i !== at && "opacity-0")}
            style={{ objectPosition: view.position, transformOrigin: view.position, scale: view.zoom }}
          />
        ))}
        <a href={href} tabIndex={-1} aria-hidden className="absolute inset-0" draggable={false} />
        {last > 0 && (
          <>
            <input
              type="range"
              min={1}
              max={views.length}
              value={at + 1}
              aria-label={`Pictures of ${name}`}
              aria-valuetext={`${at + 1} of ${views.length}, ${views[at].alt}`}
              onChange={(event) => setAt(clamp(Number(event.target.value) - 1))}
              className="peer pointer-events-none absolute inset-0 size-full opacity-0"
            />
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-inset peer-focus-visible:ring-4 peer-focus-visible:ring-ring" />
            <span aria-hidden className="pointer-events-none absolute inset-x-4 bottom-3 flex gap-1.5">
              {views.map((_, i) => (
                <span key={i} className={cn("h-1 flex-1 rounded-full bg-black/25 transition-colors duration-150", i === at && "bg-white")} />
              ))}
            </span>
          </>
        )}
      </div>

      <div className="mt-3.5 flex items-baseline justify-between gap-4 px-1">
        <h3 id={`${id}name`} className="min-w-0 font-medium">
          <a href={href} className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
            {name}
          </a>
        </h3>
        <p className="font-medium tabular-nums">{price}</p>
      </div>
      {note && <p className="px-1 text-sm text-muted-foreground">{note}</p>}

      <div ref={box} role="group" aria-labelledby={`${id}name`} className="mt-3.5 h-11">
        {count ? (
          <div className="flex h-full items-center justify-between rounded-full bg-secondary text-secondary-foreground">
            <button type="button" aria-label="One less" onClick={() => change(count - 1, count === 1 ? "add" : undefined)} className={round}>
              <MinusIcon size={18} />
            </button>
            <span className="grid overflow-hidden text-center text-sm font-medium tabular-nums">
              <span key={count} className="transition-[translate,opacity] duration-250 ease-out motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">
                {count} in your bag
              </span>
            </span>
            <button type="button" data-more="" aria-label="One more" disabled={count >= max} onClick={() => change(count + 1)} className={round}>
              <PlusIcon size={18} />
            </button>
          </div>
        ) : (
          <button type="button" data-add="" onClick={() => change(1, "more")} className="h-full w-full rounded-full bg-primary text-sm font-medium text-primary-foreground transition-transform duration-150 outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] motion-reduce:transition-none">
            {addLabel}
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {count ? `${count} of ${name} in your bag` : ""}
      </p>
    </article>
  );
}
