"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface PileUpSheet {
  title: string;
  /** Short text at the far end of the edge. */
  note?: React.ReactNode;
  /** Any CSS color for the paper. Follows the card color when left out. */
  color?: string;
  /** Any CSS color for the text on it. */
  ink?: string;
  content: React.ReactNode;
}

export interface PileUpProps extends Omit<React.ComponentProps<"ol">, "children"> {
  sheets: PileUpSheet[];
  /** Height of the edge that stays in sight, in pixels. */
  edge?: number;
  /** Space above the pile, in pixels. Raise it when your page has a fixed header. */
  top?: number;
  /** How much smaller a sheet gets with each one on top of it. 0 keeps them all the same width. */
  shrink?: number;
  /** Scroll between one sheet and the next, in pixels. */
  gap?: number;
}

/** Sheets that pile up as you scroll. Every title stays in sight, and pressing one brings you back to it. */
export function PileUp({ sheets, edge = 64, top = 16, shrink = 0.025, gap = 96, className, style, ref, ...props }: PileUpProps) {
  const root = React.useRef<HTMLOListElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const count = sheets.length;

  // Every sheet is as tall as the tallest, so none peeks out from under the next.
  React.useEffect(() => {
    const list = root.current!;
    const insides = Array.from(list.querySelectorAll<HTMLElement>("[data-inside]"));
    const measure = () => list.style.setProperty("--tall", `${Math.max(...insides.map((node) => node.offsetHeight))}px`);
    const resize = new ResizeObserver(measure);
    insides.forEach((node) => resize.observe(node));
    return () => resize.disconnect();
  }, [count]);

  React.useEffect(() => {
    const list = root.current!;
    const rows = Array.from(list.children) as HTMLElement[];
    const papers = rows.map((row) => row.firstElementChild as HTMLElement);
    let frame = 0;
    let visible = false;
    const paint = () => {
      frame = 0;
      const box = list.getBoundingClientRect();
      const tall = rows[0].offsetHeight;
      let above = 0;
      for (let i = count - 1; i >= 0; i--) {
        papers[i].style.transform = above ? `scale(${1 - above * shrink})` : "";
        papers[i].style.setProperty("--shade", String(Math.min(1, above) * 0.05 + above * 0.02));
        // How far this one has come over the sheet before it.
        const rest = parseFloat(getComputedStyle(rows[i]).top);
        const natural = box.top + i * (tall + gap);
        above += Math.min(1, Math.max(0, 1 - (natural - rest) / tall));
      }
    };
    const ask = () => {
      if (visible) frame ||= requestAnimationFrame(paint);
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      ask();
    });
    paint();
    seen.observe(list);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [count, gap, shrink, edge, top]);

  const go = (i: number) => {
    const list = root.current!;
    const row = list.children[i] as HTMLElement;
    const natural = list.getBoundingClientRect().top + window.scrollY + i * (row.offsetHeight + gap);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: natural - parseFloat(getComputedStyle(row).top), behavior: still ? "instant" : "smooth" });
  };
  const covered = (i: number) => {
    const next = root.current!.children[i + 1]?.getBoundingClientRect();
    const row = root.current!.children[i].getBoundingClientRect();
    return !!next && next.top < row.top + row.height * 0.6;
  };

  // On a low screen the pile moves up until the last lines of the sheet fit.
  const rest = (i: number) => `min(${top + i * edge}px, 100svh - var(--tall) - 16px)`;

  return (
    <ol
      ref={root}
      className={cn("flex flex-col", className)}
      style={{ "--tall": "26rem", ...style } as React.CSSProperties}
      {...props}
    >
      {sheets.map((sheet, i) => {
        // Space below, taken back above the next one, lets the whole pile leave together.
        const below = (at: number) => `(${rest(count - 1)} - ${rest(at)})`;
        return (
          <li
            key={sheet.title}
            className="sticky"
            style={{ top: rest(i), marginBottom: `calc(${below(i)})`, marginTop: i ? `calc(${gap}px - ${below(i - 1)})` : undefined }}
            onFocusCapture={(event) => {
              if (!(event.target as Element).closest("[data-edge]") && covered(i)) go(i);
            }}
          >
            <article
              className="relative min-h-(--tall) origin-top overflow-clip rounded-3xl border bg-card text-card-foreground shadow-[0_-6px_24px_-12px_#0003] after:pointer-events-none after:absolute after:inset-0 after:bg-black after:opacity-(--shade)"
              style={{ background: sheet.color, color: sheet.ink, borderColor: sheet.color && "transparent" }}
            >
              <div data-inside="">
                <h3 data-edge="">
                  <button
                    type="button"
                    onClick={() => go(i)}
                    className="flex w-full items-center justify-between gap-4 rounded-t-3xl px-5 text-left text-lg font-semibold tracking-tight -outline-offset-4 outline-none focus-visible:outline-3 focus-visible:outline-current md:px-8 md:text-xl"
                    style={{ height: edge }}
                  >
                    <span className="truncate">{sheet.title}</span>
                    {sheet.note && <span className="shrink-0 text-sm font-medium tracking-normal">{sheet.note}</span>}
                  </button>
                </h3>
                {sheet.content}
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
