"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface OpenWideProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Words before the window. */
  before: string;
  /** Words after the window. */
  after: string;
  /** Picture or video. It starts as a small window in the headline and ends as the whole screen. */
  visual: React.ReactNode;
  /** Shown over the picture once it is open. */
  children?: React.ReactNode;
  /** Scroll distance until it is open, in screens. */
  length?: number;
  /** Corners of the small window, in pixels. */
  radius?: number;
  /** Shade behind what you show over the picture, from 0 to 1. */
  shade?: number;
}

/** A headline with a window in it. Scroll, and the window pushes the words aside until it fills the screen. */
export function OpenWide({ before, after, visual, children, length = 1.2, radius = 24, shade = 0.55, className, style, ref, ...props }: OpenWideProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const node = root.current!;
    const [stage, slot, first, second, pane, picture] = ["stage", "slot", "first", "second", "pane", "picture"].map((name) => node.querySelector<HTMLElement>(`[data-part=${name}]`)!);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = false;

    const paint = () => {
      frame = 0;
      const [width, height] = [stage.clientWidth, stage.clientHeight];
      const raw = Math.min(1, Math.max(0, -node.getBoundingClientRect().top / (height * length)));
      const p = still.matches ? Math.round(raw) : raw * raw * (3 - 2 * raw);
      // Offsets ignore transforms, so the resting place can be read at any time.
      const box = { left: slot.offsetLeft, top: slot.offsetTop, width: slot.offsetWidth, height: slot.offsetHeight };
      const left = box.left * (1 - p);
      const top = box.top * (1 - p);
      const right = (width - box.left - box.width) * (1 - p);
      const bottom = (height - box.top - box.height) * (1 - p);
      pane.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius * (1 - p)}px)`;
      const small = Math.max(box.width / width, box.height / height);
      picture.style.transform = `translate(${(left - right) / 2}px, ${(top - bottom) / 2}px) scale(${small + (1 - small) * p})`;
      // The edges of the window push the words: sideways when they share a line, up and down when they do not.
      const beside = first.offsetTop < box.top + box.height && second.offsetTop < box.top + box.height && first.offsetLeft + first.offsetWidth <= box.left + 1;
      first.style.transform = beside ? `translateX(${left - box.left}px)` : `translateY(${top - box.top}px)`;
      second.style.transform = beside ? `translateX(${width - right - box.left - box.width}px)` : `translateY(${height - bottom - box.top - box.height}px)`;
      setOpen(p > 0.92);
    };
    const ask = () => {
      if (visible) frame ||= requestAnimationFrame(paint);
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      ask();
    });
    const resize = new ResizeObserver(paint);
    paint();
    seen.observe(node);
    resize.observe(stage);
    resize.observe(slot);
    window.addEventListener("scroll", ask, { passive: true });
    still.addEventListener("change", ask);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", ask);
      still.removeEventListener("change", ask);
    };
  }, [length, radius, before, after]);

  const finish = () => {
    const node = root.current!;
    if (!open) window.scrollTo({ top: node.getBoundingClientRect().bottom + window.scrollY - window.innerHeight });
  };

  return (
    <section ref={root} className={cn("relative", className)} style={{ ...style, height: `${(length + 1.25) * 100}svh` }} {...props}>
      <div data-part="stage" className="sticky top-0 h-svh overflow-clip">
        <h2 className="flex h-full flex-col items-center justify-center gap-x-[0.28em] gap-y-[0.12em] px-5 text-[clamp(2.75rem,8.4vw,8.5rem)] leading-none font-semibold tracking-tighter md:flex-row">
          <span data-part="first" className="whitespace-nowrap">{before}</span>
          <span data-part="slot" aria-hidden className="h-[1.5em] w-[2.6em] shrink-0 md:h-[0.86em] md:w-[1.7em]" />
          <span data-part="second" className="whitespace-nowrap">{after}</span>
        </h2>
        <div data-part="pane" className="absolute inset-0 overflow-hidden bg-muted" style={{ clipPath: "inset(50%)" }}>
          <div data-part="picture" className="size-full will-change-transform *:size-full *:object-cover">
            {visual}
          </div>
        </div>
        {children && (
          <div onFocus={finish} className={cn("absolute inset-0 flex items-end text-white transition-opacity duration-500 motion-reduce:transition-none", !open && "pointer-events-none opacity-0")} style={{ backgroundImage: `linear-gradient(to top, rgb(0 0 0 / ${shade}), transparent 75%)` }}>
            <div className={cn("w-full p-6 transition-[translate] duration-700 ease-out motion-reduce:transition-none md:p-12", !open && "translate-y-6")}>{children}</div>
          </div>
        )}
      </div>
    </section>
  );
}
