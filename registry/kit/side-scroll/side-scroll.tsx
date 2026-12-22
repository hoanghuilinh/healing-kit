"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SideScrollProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Name of the section. It stays put while the panels go by. */
  title: React.ReactNode;
  /** Goes across from the title, such as a line of text or a link. */
  aside?: React.ReactNode;
  /** The panels. Give each one a width. They are as tall as the row. */
  children: React.ReactNode;
  /** Space between panels, in pixels. */
  gap?: number;
  /** Pixels the row moves for each pixel you scroll. */
  speed?: number;
  /** Show the line that says how far along you are. */
  progress?: boolean;
}

/** A row of panels that goes by sideways while you scroll down. On touch screens it is a row you swipe. */
export function SideScroll({ title, aside, children, gap = 20, speed = 1, progress = true, className, style, ref, ...props }: SideScrollProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const view = React.useRef<HTMLDivElement>(null);
  const row = React.useRef<HTMLDivElement>(null);
  const bar = React.useRef<HTMLSpanElement>(null);
  // Pixels of row that do not fit. Null leaves the plain row that scrolls by hand.
  const [extra, setExtra] = React.useState<number | null>(null);
  const pinned = extra !== null;

  React.useLayoutEffect(() => {
    const byHand = window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)");
    const [line, scroller] = [row.current!, view.current!];
    const measure = () => {
      const more = line.scrollWidth - scroller.clientWidth;
      setExtra(byHand.matches || more <= 0 ? null : more);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(scroller);
    for (const panel of line.children) resize.observe(panel);
    byHand.addEventListener("change", measure);
    return () => {
      resize.disconnect();
      byHand.removeEventListener("change", measure);
    };
  }, [children, gap]);

  React.useEffect(() => {
    const node = root.current!;
    const line = row.current!;
    const scroller = view.current!;
    let frame = 0;
    let visible = false;
    const paint = () => {
      frame = 0;
      const at = extra === null ? scroller.scrollLeft : Math.min(extra, Math.max(0, -node.getBoundingClientRect().top * speed));
      const whole = extra ?? line.scrollWidth - scroller.clientWidth;
      line.style.transform = extra === null ? "" : `translate3d(${-at}px, 0, 0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${whole > 0 ? at / whole : 1})`;
    };
    const ask = () => {
      if (visible) frame ||= requestAnimationFrame(paint);
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      ask();
    });
    paint();
    seen.observe(node);
    window.addEventListener("scroll", ask, { passive: true });
    scroller.addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      window.removeEventListener("scroll", ask);
      scroller.removeEventListener("scroll", ask);
    };
  }, [extra, speed]);

  // Tabbing to something further along brings it into view.
  const reveal = (event: React.FocusEvent) => {
    if (extra === null || !event.target.matches(":focus-visible")) return;
    const panel = Array.from(row.current!.children).find((item) => item.contains(event.target));
    if (!panel) return;
    const at = panel.getBoundingClientRect().left - row.current!.getBoundingClientRect().left;
    const top = root.current!.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + Math.min(extra, Math.max(0, at - gap)) / speed });
  };

  return (
    <section ref={root} className={cn("relative", className)} style={{ ...style, height: pinned ? `calc(100svh + ${extra / speed}px)` : style?.height }} {...props}>
      <div className={cn("flex flex-col overflow-x-clip py-8 md:py-10", pinned ? "sticky top-0 h-svh" : "h-[min(100svh,46rem)]")}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 px-(--edge) [--edge:1.25rem] md:[--edge:2.5rem]">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance md:text-5xl">{title}</h2>
          {aside && <div className="max-w-xs text-pretty text-muted-foreground">{aside}</div>}
        </div>
        <div
          ref={view}
          tabIndex={pinned ? undefined : 0}
          role={pinned ? undefined : "group"}
          aria-label={pinned ? undefined : "Scrolls sideways"}
          onFocus={reveal}
          className={cn("mt-7 min-h-0 flex-1 outline-none [--edge:1.25rem] focus-visible:ring-3 focus-visible:ring-ring md:mt-9 md:[--edge:2.5rem]", !pinned && "snap-x snap-proximity scroll-px-(--edge) overflow-x-auto overscroll-x-contain [scrollbar-width:none]")}
        >
          <div ref={row} className="flex h-full w-max px-(--edge) *:h-full *:shrink-0 *:snap-start" style={{ gap }}>
            {children}
          </div>
        </div>
        {progress && (
          <div aria-hidden className="mx-5 mt-7 h-0.5 overflow-hidden rounded-full bg-border md:mx-10 md:mt-9">
            <span ref={bar} className="block h-full origin-left bg-foreground" style={{ transform: "scaleX(0)" }} />
          </div>
        )}
      </div>
    </section>
  );
}
