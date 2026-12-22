"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface LoosePrintsProps extends React.ComponentProps<"section"> {
  /** Six to ten pictures. They are decoration, so say what matters in the text. */
  images: string[];
  /** How far the pointer goes before the next print is laid down, in pixels. */
  spacing?: number;
  /** Width of a print, in pixels. */
  size?: number;
  /** How crooked the prints lie, in degrees. */
  tilt?: number;
}

// Where the prints lie when nobody is playing: around the edges, clear of the middle.
const HOMES = [[9, 20], [89, 74], [80, 13], [25, 93], [98, 34], [0, 71], [52, 99], [58, 3], [33, 4], [70, 96]];
const lean = (i: number) => Math.sin(i * 12.9 + 1) * 1;

/** The pointer lays pictures down like prints on a table. When it stops, they slide back out of the way. */
export function LoosePrints({ ref, images, spacing = 90, size = 190, tilt = 9, className, children, ...props }: LoosePrintsProps) {
  const root = React.useRef<HTMLElement>(null);
  const table = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);

  React.useEffect(() => {
    const host = root.current!;
    const prints = Array.from(table.current!.children) as HTMLElement[];
    let next = 0;
    let top = 1;
    let last: { x: number; y: number } | null = null;
    let wait: ReturnType<typeof setTimeout>;
    const put = (print: HTMLElement, left: string, up: string, turn: number) => {
      print.style.left = left;
      print.style.top = up;
      print.style.rotate = `${turn}deg`;
    };
    const home = () => {
      last = null;
      prints.forEach((print, i) => {
        if (!print.dataset.out) return;
        delete print.dataset.out;
        print.style.transitionDelay = `${(i % 5) * 45}ms`;
        put(print, `${HOMES[i][0]}%`, `${HOMES[i][1]}%`, lean(i) * tilt);
      });
    };
    const move = (event: PointerEvent) => {
      clearTimeout(wait);
      wait = setTimeout(home, 900);
      const box = host.getBoundingClientRect();
      const at = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (!last) {
        last = at;
        return;
      }
      if (Math.hypot(at.x - last.x, at.y - last.y) < spacing) return;
      // A print leans into the direction it was thrown.
      const throwing = Math.max(-1, Math.min(1, (at.x - last.x) / spacing));
      last = at;
      const print = prints[next];
      next = (next + 1) % prints.length;
      print.dataset.out = "true";
      print.style.zIndex = String(++top);
      print.style.transitionDelay = "0ms";
      put(print, `${at.x}px`, `${at.y}px`, (throwing * 0.5 + lean(top) * 0.8) * tilt);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        print.animate([{ scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
    };
    const leave = () => {
      clearTimeout(wait);
      wait = setTimeout(home, 250);
    };
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(wait);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [images, spacing, tilt]);

  return (
    <section ref={root} className={cn("relative isolate touch-pan-y overflow-hidden", className)} {...props}>
      <div ref={table} aria-hidden className="pointer-events-none absolute inset-0 select-none">
        {images.slice(0, HOMES.length).map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            draggable={false}
            className="absolute aspect-[4/5] max-w-[34vw] -translate-1/2 rounded-md bg-muted object-cover shadow-lg ring-1 shadow-black/20 ring-black/10 transition-[left,top,rotate] duration-700 ease-[cubic-bezier(.3,.9,.3,1)] data-out:transition-none motion-reduce:transition-none"
            style={{ width: size, left: `${HOMES[i][0]}%`, top: `${HOMES[i][1]}%`, rotate: `${lean(i) * tilt}deg` }}
          />
        ))}
      </div>
      <div className="pointer-events-none relative z-[1] [&_a]:pointer-events-auto [&_button]:pointer-events-auto">{children}</div>
    </section>
  );
}
