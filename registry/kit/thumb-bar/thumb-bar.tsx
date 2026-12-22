"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ThumbBarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  /** The icon while the tab is open. A filled one reads best. */
  activeIcon?: React.ReactNode;
  /** A number to show, or true for a dot. */
  badge?: number | boolean;
}

export interface ThumbBarProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
  items: ThumbBarItem[];
  value: string;
  onValueChange?: (id: string) => void;
  /** Names under every icon, or only in the open tab. */
  labels?: "all" | "open";
  /** Gets out of the way while people scroll down, and comes back when they scroll up. */
  hide?: boolean;
  /** The element that scrolls. Default is the page. */
  scroller?: React.RefObject<HTMLElement | null>;
}

/** A bottom bar for phones. Tap a tab, or lay your thumb on the bar and slide until the right one is under it. */
export function ThumbBar({ ref, items, value, onValueChange, labels = "all", hide = true, scroller, className, ...props }: ThumbBarProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const row = React.useRef<HTMLDivElement>(null);
  const [over, setOver] = React.useState<number | null>(null);
  const [away, setAway] = React.useState(false);
  const slide = React.useRef<{ x: number; far: boolean } | null>(null);
  const open = Math.max(0, items.findIndex((item) => item.id === value));
  const at = over ?? open;

  React.useEffect(() => {
    if (!hide) return;
    const target = scroller?.current ?? window;
    const read = () => scroller?.current?.scrollTop ?? window.scrollY;
    let last = read();
    const listen = () => {
      const now = read();
      // Small shakes of the thumb do not count.
      if (Math.abs(now - last) < 8) return;
      setAway(now > last && now > 48);
      last = now;
    };
    target.addEventListener("scroll", listen, { passive: true });
    return () => target.removeEventListener("scroll", listen);
  }, [hide, scroller]);

  const under = (x: number) => {
    const box = row.current!.getBoundingClientRect();
    return Math.max(0, Math.min(items.length - 1, Math.floor(((x - box.left) / box.width) * items.length)));
  };
  const follow = (x: number) => {
    const box = row.current!.getBoundingClientRect();
    const half = box.width / items.length / 2;
    row.current!.style.setProperty("--thumb", `${Math.max(0, Math.min(box.width - half * 2, x - box.left - half))}px`);
  };

  return (
    <nav
      ref={root}
      aria-label="Main"
      className={cn("fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-350 ease-[cubic-bezier(0.3,0.9,0.3,1)] has-focus-visible:translate-y-0 motion-reduce:transition-none", hide && away && "translate-y-full", className)}
      {...props}
    >
      <div
        ref={row}
        className="relative grid w-full max-w-md auto-cols-fr grid-flow-col touch-pan-y rounded-full border bg-background p-1 shadow-lg select-none"
        onPointerDown={(event) => {
          if (event.button === 0) slide.current = { x: event.clientX, far: false };
        }}
        onPointerMove={(event) => {
          const was = slide.current;
          if (!was) return;
          if (!was.far) {
            if (Math.abs(event.clientX - was.x) < 8) return;
            was.far = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          follow(event.clientX);
          setOver(under(event.clientX));
        }}
        onPointerUp={(event) => {
          const was = slide.current;
          slide.current = null;
          setOver(null);
          if (was?.far) onValueChange?.(items[under(event.clientX)].id);
        }}
        onPointerCancel={() => {
          slide.current = null;
          setOver(null);
        }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-1">
          <span
            className={cn("block h-full rounded-full bg-accent motion-reduce:transition-none", over === null ? "transition-[translate,scale] duration-450 ease-[cubic-bezier(0.25,1.3,0.4,1)]" : "scale-y-108 transition-[scale] duration-200")}
            style={{ width: `${100 / items.length}%`, translate: over === null ? `${open * 100}% 0` : "var(--thumb) 0" }}
          />
        </span>
        {items.map((item, i) => {
          const on = i === at;
          const count = typeof item.badge === "number" ? item.badge : 0;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={i === open ? "page" : undefined}
              onClick={(event) => (event.detail === 0 || over === null) && onValueChange?.(item.id)}
              className="group relative flex h-14 min-w-0 flex-col items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <span className={cn("relative grid size-6 place-items-center transition-[translate,scale] duration-350 ease-[cubic-bezier(0.25,1.5,0.4,1)] motion-reduce:transition-none [&_svg]:size-6", over !== null && on && "-translate-y-1 scale-125", labels === "open" && !on && "translate-y-2")}>
                <span className={cn("col-start-1 row-start-1 transition-opacity duration-200", on && item.activeIcon && "opacity-0")}>{item.icon}</span>
                {item.activeIcon && <span className={cn("col-start-1 row-start-1 transition-opacity duration-200", !on && "opacity-0")}>{item.activeIcon}</span>}
                {item.badge && (
                  <span aria-hidden className={cn("absolute -top-1 left-3.5 rounded-full bg-foreground text-center text-[0.6875rem] leading-4 font-semibold text-background tabular-nums ring-2 ring-background", count ? "h-4 min-w-4 px-1" : "top-0 left-4 size-2")}>
                    {count > 99 ? "99+" : count || ""}
                  </span>
                )}
              </span>
              <span className={cn("mt-0.5 max-w-full truncate px-1 text-xs leading-4 transition-[opacity,translate] duration-200 motion-reduce:transition-none", on ? "font-semibold" : "text-foreground/75", labels === "open" && !on && "translate-y-1 opacity-0")}>{item.label}</span>
              {item.badge && <span className="sr-only">{count ? `, ${count} new` : ", something new"}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
