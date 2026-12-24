"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface DockItem {
  label: string;
  icon: React.ReactNode;
  href?: string;
  onSelect?: () => void;
  /** Shows a dot under the item, for open or current. */
  active?: boolean;
}

export interface DockProps extends Omit<React.ComponentProps<"nav">, "children"> {
  items: DockItem[];
  /** Size of an item at rest, in pixels. Smaller when the screen is too narrow for the whole row. */
  size?: number;
  /** Size of the item under the pointer, relative to rest. */
  magnify?: number;
  /** How many neighbors on each side react. */
  reach?: number;
  /** Space between items, in pixels. */
  gap?: number;
}

const onResize = (notify: () => void) => {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
};

/** A row of shortcuts that swells under the pointer, a finger or the arrow keys. */
export function Dock({
  items,
  size = 48,
  magnify = 1.6,
  reach = 2.5,
  gap = 8,
  className,
  "aria-label": label = "Dock",
  ...props
}: DockProps) {
  const row = React.useRef<HTMLDivElement>(null);
  const bar = React.useRef<HTMLDivElement>(null);
  const aim = React.useRef<(x: number | null) => void>(() => {});
  const [near, setNear] = React.useState(-1);
  const [stop, setStop] = React.useState(0);
  const count = items.length;
  const screen = React.useSyncExternalStore(onResize, () => document.documentElement.clientWidth, () => Infinity);
  const tile = Math.min(size, Math.floor((screen - 24 - (count - 1) * gap) / count));
  const step = tile + gap;
  const width = count * step - gap;

  React.useEffect(() => {
    const nodes = Array.from(row.current?.querySelectorAll<HTMLElement>("[data-dock-item]") ?? []);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    let goalX = width / 2;
    let x = goalX;
    let goalOn = 0;
    let on = 0;

    const paint = () => {
      // Place items by their size at rest, then push neighbors apart. No layout is read or written per item.
      const scales = nodes.map((_, i) => {
        const away = Math.min(1, Math.abs(i * step + tile / 2 - x) / (reach * step));
        return 1 + (magnify - 1) * on * Math.cos((away * Math.PI) / 2) ** 2;
      });
      const grown = scales.reduce((sum, s) => sum + (s - 1) * tile, 0);
      let edge = -grown * Math.min(1, Math.max(0, x / width));
      const start = edge;
      nodes.forEach((node, i) => {
        const w = tile * scales[i];
        node.style.transform = `translateX(${(edge - i * step).toFixed(2)}px) scale(${scales[i].toFixed(4)})`;
        edge += w + gap;
      });
      if (bar.current) {
        bar.current.style.left = `${start - 8}px`;
        bar.current.style.width = `${width + grown + 16}px`;
      }
    };
    const tick = (now: number) => {
      const ease = 1 - Math.exp(-(now - last) / 55);
      last = now;
      on += (goalOn - on) * ease;
      x += (goalX - x) * ease;
      const settled = Math.abs(goalOn - on) < 0.002 && Math.abs(goalX - x) < 0.1;
      if (settled) {
        on = goalOn;
        x = goalX;
      }
      paint();
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    aim.current = (next) => {
      if (still) return;
      if (next !== null) {
        if (on < 0.02) x = next;
        goalX = next;
      }
      goalOn = next === null ? 0 : 1;
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [count, tile, gap, step, width, magnify, reach]);

  const follow = (event: React.PointerEvent) => {
    const x = event.clientX - row.current!.getBoundingClientRect().left;
    aim.current(x);
    setNear(Math.max(0, Math.min(count - 1, Math.floor(x / step))));
  };
  const leave = () => {
    aim.current(null);
    setNear(-1);
  };
  const go = (event: React.KeyboardEvent) => {
    const next = { ArrowRight: stop + 1, ArrowLeft: stop - 1, Home: 0, End: count - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + count) % count;
    row.current?.querySelectorAll<HTMLElement>("[data-dock-item]")[index]?.focus();
  };

  return (
    <nav aria-label={label} className={cn("inline-block touch-none p-2", className)} {...props}>
      <div
        ref={row}
        role="toolbar"
        aria-label={label}
        className="relative flex items-end"
        style={{ width, height: tile, gap }}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={leave}
        onPointerUp={(event) => event.pointerType !== "mouse" && leave()}
        onKeyDown={go}
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && leave()}
      >
        <div ref={bar} aria-hidden className="absolute -inset-y-2 -left-2 rounded-[1.25rem] border bg-card/90 shadow-lg" style={{ width: width + 16 }} />
        {items.map((item, i) => {
          const Tag = item.href ? "a" : "button";
          return (
            <Tag
              key={item.label}
              data-dock-item
              {...(item.href ? { href: item.href } : { type: "button" as const })}
              aria-label={item.label}
              aria-current={item.active || undefined}
              tabIndex={i === stop ? 0 : -1}
              onClick={item.onSelect}
              onFocus={(event) => {
                setStop(i);
                if (!event.currentTarget.matches(":focus-visible")) return;
                setNear(i);
                aim.current(i * step + tile / 2);
              }}
              className="group relative grid shrink-0 origin-bottom place-items-center rounded-[28%] outline-none focus-visible:ring-3 focus-visible:ring-ring"
              style={{ width: tile, height: tile }}
            >
              <span className="grid size-full place-items-center overflow-hidden rounded-[inherit] transition-[scale] duration-150 group-active:scale-92">
                {item.icon}
              </span>
              {item.active && <span aria-hidden className="absolute -bottom-1.5 size-1 rounded-full bg-foreground" />}
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute bottom-full mb-1.5 rounded-md bg-foreground px-1.5 py-0.5 text-[0.625rem] font-medium whitespace-nowrap text-background transition-opacity duration-150",
                  near === i ? "opacity-100" : "opacity-0",
                )}
              >
                {item.label}
              </span>
            </Tag>
          );
        })}
      </div>
    </nav>
  );
}
