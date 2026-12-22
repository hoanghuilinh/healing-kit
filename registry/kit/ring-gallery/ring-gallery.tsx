"use client";

import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface RingGalleryItem {
  src: string;
  alt: string;
  title?: string;
  text?: string;
}

export interface RingGalleryProps extends React.ComponentProps<"div"> {
  items: RingGalleryItem[];
  /** Name of the gallery for screen readers. */
  label: string;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Degrees between two pictures. More means a tighter ring. */
  bend?: number;
  /** Width of a picture, in pixels. Shrinks on small screens. */
  size?: number;
  /** Space between pictures, as a share of their width. */
  gap?: number;
}

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** You stand inside a ring of pictures. Drag to spin it, let go and it settles on one. */
export function RingGallery({ ref, items, label, defaultIndex = 0, onIndexChange, bend = 24, size = 300, gap = 0.08, className, ...props }: RingGalleryProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const ring = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(defaultIndex);
  const spin = React.useRef({ at: defaultIndex, speed: 0, goal: defaultIndex, frame: 0 });
  const grab = React.useRef<{ x: number; from: number; last: number; moved: boolean } | null>(null);

  // A short list goes around more than once, so the ring is never open at the back.
  const copies = Math.max(1, Math.ceil(7 / items.length));
  const count = items.length * copies;

  const draw = React.useEffectEvent(() => {
    const radius = (1 + gap) / (2 * Math.tan((bend * Math.PI) / 360));
    [...(ring.current?.children ?? [])].forEach((child, i) => {
      const node = child as HTMLElement;
      const off = wrap(i - spin.current.at + count / 2, count) - count / 2;
      const angle = off * bend;
      const hidden = Math.abs(angle) > 88 || Math.abs(off) > 3.2;
      node.style.visibility = hidden ? "hidden" : "visible";
      node.style.transform = `translateZ(calc(var(--w) * ${radius})) rotateY(${-angle}deg) translateZ(calc(var(--w) * ${-radius}))`;
      node.style.setProperty("--off", String(Math.min(1, Math.abs(off) / 2.6)));
    });
  });
  const settle = React.useEffectEvent((goal: number) => {
    const it = spin.current;
    it.goal = goal;
    const next = wrap(goal, items.length);
    if (next !== index) {
      setIndex(next);
      onIndexChange?.(next);
    }
    cancelAnimationFrame(it.frame);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      it.at = goal;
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
        it.speed += ((goal - it.at) * 70 - it.speed * 15) * (time / steps);
        it.at += it.speed * (time / steps);
      }
      if (Math.abs(goal - it.at) < 0.001 && Math.abs(it.speed) < 0.01) {
        it.at = goal;
        it.speed = 0;
        return draw();
      }
      draw();
      it.frame = requestAnimationFrame(step);
    };
    it.frame = requestAnimationFrame(step);
  });

  React.useLayoutEffect(() => draw(), [items, bend, gap, count]);
  React.useEffect(() => {
    const it = spin.current;
    return () => cancelAnimationFrame(it.frame);
  }, []);

  const drop = () => {
    const was = grab.current;
    grab.current = null;
    const it = spin.current;
    if (was?.moved) settle(Math.round(it.at + it.speed * 0.28));
  };
  const now = items[index];
  const round = "grid size-11 place-items-center rounded-full border bg-background text-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <div ref={root} role="group" aria-roledescription="carousel" aria-label={label} className={cn("@container/ring w-full overflow-hidden", className)} {...props}>
      <div
        ref={ring}
        style={{ "--w": `min(${size}px, 62cqw)` } as React.CSSProperties}
        className="relative h-[calc(var(--w)*1.72)] cursor-grab touch-pan-y perspective-[calc(var(--w)*4)] select-none active:cursor-grabbing"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          grab.current = { x: event.clientX, from: spin.current.at, last: event.timeStamp, moved: false };
        }}
        onPointerMove={(event) => {
          const was = grab.current;
          if (!was) return;
          const by = event.clientX - was.x;
          const it = spin.current;
          if (!was.moved) {
            if (Math.abs(by) < 6) return;
            was.moved = true;
            was.from = it.at;
            was.x = event.clientX;
            event.currentTarget.setPointerCapture(event.pointerId);
            cancelAnimationFrame(it.frame);
            return;
          }
          const next = was.from - by / (ring.current!.firstElementChild as HTMLElement).offsetWidth;
          const time = Math.max(1, event.timeStamp - was.last) / 1000;
          // Recent movement counts most, so holding still before letting go means no throw.
          const keep = Math.exp(-time / 0.03);
          it.speed = it.speed * keep + ((next - it.at) / time) * (1 - keep);
          it.at = next;
          was.last = event.timeStamp;
          draw();
        }}
        onPointerUp={(event) => {
          const was = grab.current;
          if (was?.moved) return drop();
          grab.current = null;
          // A tap on a picture at the side brings it to the front.
          const hit = [...ring.current!.children].indexOf((event.target as Element).closest("[data-slide]")!);
          if (hit >= 0) settle(Math.round(spin.current.goal + wrap(hit - spin.current.goal + count / 2, count) - count / 2));
        }}
        onPointerCancel={drop}
      >
        {Array.from({ length: count }, (_, i) => {
          const item = items[i % items.length];
          const shown = i % items.length === index && i < items.length;
          return (
            <div key={i} data-slide="" aria-hidden={!shown} className="absolute top-1/2 left-1/2 -mt-[calc(var(--w)*0.65)] -ml-[calc(var(--w)/2)] aspect-[1/1.3] w-(--w) overflow-hidden rounded-2xl bg-muted backface-hidden">
              <img src={item.src} alt={shown ? item.alt : ""} draggable={false} className="size-full object-cover" />
              <span aria-hidden className="absolute inset-0 bg-background" style={{ opacity: "calc(var(--off, 0) * 0.72)" }} />
            </div>
          );
        })}
      </div>
      <div className="mx-auto flex max-w-xl items-center justify-between gap-4 px-5">
        <button type="button" aria-label="Picture before" onClick={() => settle(spin.current.goal - 1)} className={round}>
          <ArrowLeftIcon size={18} />
        </button>
        <p aria-live="polite" className="min-w-0 text-center">
          <span className="block font-semibold">{now.title ?? now.alt}</span>
          {now.text && <span className="block text-sm text-muted-foreground">{now.text}</span>}
        </p>
        <button type="button" aria-label="Picture after" onClick={() => settle(spin.current.goal + 1)} className={round}>
          <ArrowRightIcon size={18} />
        </button>
      </div>
    </div>
  );
}
