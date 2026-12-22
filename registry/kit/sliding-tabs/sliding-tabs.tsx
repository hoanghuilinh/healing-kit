"use client";

import * as React from "react";
import { Tabs } from "@base-ui/react/tabs";

import { cn } from "@/lib/utils";

export interface SlidingTabsItem {
  value: string;
  label: string;
  icon?: React.ReactNode;
  /** Shown under the row while this tab is on. */
  content?: React.ReactNode;
}

export interface SlidingTabsProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  items: SlidingTabsItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Milliseconds from one tab to the next. */
  duration?: number;
  /** How far the pill stretches on the way. 0 slides it at a fixed size, 1 covers both tabs. */
  stretch?: number;
}

/** Tabs whose pill stretches to the next one. Labels change color exactly where its edge passes. */
export function SlidingTabs({
  items,
  value,
  defaultValue,
  onValueChange,
  duration = 420,
  stretch = 1,
  className,
  "aria-label": label = "Sections",
  ...props
}: SlidingTabsProps) {
  const [inner, setInner] = React.useState(defaultValue ?? items[0]?.value);
  const current = value ?? inner;
  const list = React.useRef<HTMLDivElement>(null);
  const cover = React.useRef<HTMLDivElement>(null);
  const spot = React.useRef<[number, number] | null>(null);

  React.useLayoutEffect(() => {
    const row = list.current;
    const layer = cover.current;
    if (!row || !layer) return;
    const clip = ([left, right]: [number, number]) => `inset(0 ${row.scrollWidth - right}px 0 ${left}px round 999px)`;
    const place = (animate: boolean) => {
      const tab = row.querySelector<HTMLElement>(`[data-value="${CSS.escape(current)}"]`);
      if (!tab) return;
      const to: [number, number] = [tab.offsetLeft, tab.offsetLeft + tab.offsetWidth];
      const from = spot.current;
      spot.current = to;
      layer.style.clipPath = clip(to);
      if (!animate || !from || from[0] === to[0] || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // Halfway, the pill reaches from the far edge of one tab to the far edge of the other.
      const both: [number, number] = [Math.min(from[0], to[0]), Math.max(from[1], to[1])];
      const half: [number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      const middle: [number, number] = [half[0] + (both[0] - half[0]) * stretch, half[1] + (both[1] - half[1]) * stretch];
      layer.getAnimations().forEach((running) => running.cancel());
      layer.animate(
        [
          { clipPath: clip(from), easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
          { clipPath: clip(middle), offset: 0.42, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
          { clipPath: clip(to) },
        ],
        { duration },
      );
      row.parentElement?.scrollTo({ left: tab.offsetLeft - (row.parentElement.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
    };
    place(true);
    const resize = new ResizeObserver(() => place(false));
    resize.observe(row);
    return () => resize.disconnect();
  }, [current, duration, stretch, items.length]);

  const face = "flex h-11 items-center gap-2 px-4 text-sm font-medium whitespace-nowrap";
  return (
    <Tabs.Root
      value={current}
      onValueChange={(next) => {
        setInner(String(next));
        onValueChange?.(String(next));
      }}
      className={cn("w-full", className)}
      {...props}
    >
      <div className="max-w-full overflow-x-auto rounded-full [scrollbar-width:none] sm:w-fit">
        <Tabs.List ref={list} aria-label={label} activateOnFocus className="relative flex w-max rounded-full bg-muted text-muted-foreground">
          {items.map((item) => (
            <Tabs.Tab key={item.value} value={item.value} data-value={item.value} className={cn(face, "rounded-full outline-none -outline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring")}>
              {item.icon}
              {item.label}
            </Tabs.Tab>
          ))}
          <div ref={cover} aria-hidden className="pointer-events-none absolute inset-0 flex bg-primary text-primary-foreground" style={{ clipPath: "inset(0 100% 0 0)" }}>
            {items.map((item) => (
              <span key={item.value} className={face}>
                {item.icon}
                {item.label}
              </span>
            ))}
          </div>
        </Tabs.List>
      </div>
      {items.map(
        (item) =>
          item.content && (
            <Tabs.Panel key={item.value} value={item.value} className="mt-6 rounded-lg transition-[opacity,translate] duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0">
              {item.content}
            </Tabs.Panel>
          ),
      )}
    </Tabs.Root>
  );
}
