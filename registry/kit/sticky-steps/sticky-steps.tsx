"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface StickyStep {
  title: string;
  text: React.ReactNode;
  /** Picture, video or any element. It fills the frame. */
  visual: React.ReactNode;
}

export interface StickyStepsProps extends Omit<React.ComponentProps<"div">, "children"> {
  steps: StickyStep[];
  /** Scroll distance per step, as a share of the screen height. */
  length?: number;
  /** How far the picture underneath slides while the next one covers it. 0 keeps it still. */
  drift?: number;
}

/** A story told by scrolling: the picture stays in place and each step wipes the next one over it. */
export function StickySteps({ steps, length = 0.8, drift = 0.18, className, style, ref, ...props }: StickyStepsProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [active, setActive] = React.useState(0);

  React.useEffect(() => {
    const node = root.current!;
    const texts = Array.from(node.querySelectorAll<HTMLElement>("[data-step]"));
    const layers = Array.from(node.querySelectorAll<HTMLElement>("[data-layer]"));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let visible = false;

    const paint = () => {
      frame = 0;
      const height = window.innerHeight;
      // On phones the picture sits on top, so the reading line is lower.
      const line = height * (node.offsetWidth < 768 ? 0.72 : 0.5);
      const at = texts.map((text) => {
        const box = text.getBoundingClientRect();
        return Math.min(1, Math.max(0, (line - box.top + box.height * 0.12) / (box.height * 0.45)));
      });
      layers.forEach((layer, i) => {
        const cover = i === 0 ? 1 : still ? Math.round(at[i]) : at[i];
        const next = i + 1 < at.length ? (still ? 0 : at[i + 1]) : 0;
        layer.style.clipPath = `inset(${((1 - cover) * 100).toFixed(2)}% 0 0 0)`;
        layer.style.visibility = cover === 0 || (i + 1 < at.length && at[i + 1] === 1) ? "hidden" : "visible";
        (layer.firstElementChild as HTMLElement).style.transform = `translateY(${(((1 - cover) * drift - next * drift) * 100).toFixed(2)}%)`;
      });
      setActive(Math.max(0, at.findLastIndex((value) => value > 0.5)));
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
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [steps.length, drift, length]);

  return (
    <div ref={root} className={cn("relative grid gap-x-16 md:grid-cols-2", className)} style={style} {...props}>
      <div className="sticky top-0 z-10 flex h-[56svh] items-center bg-background py-4 md:order-2 md:h-svh md:py-10">
        <div className="relative h-full max-h-[42rem] w-full overflow-hidden rounded-3xl bg-muted">
          {steps.map((step, i) => (
            <div key={step.title} data-layer aria-hidden={i !== active} className="absolute inset-0 overflow-hidden" style={{ clipPath: i ? "inset(100% 0 0 0)" : undefined }}>
              <div className="absolute inset-0 *:size-full *:object-cover">{step.visual}</div>
            </div>
          ))}
        </div>
      </div>
      <ol className="md:order-1 md:py-[8svh]">
        {steps.map((step, i) => (
          <li key={step.title} data-step className="flex min-h-(--step) items-start pt-6 max-md:last:min-h-[44svh] md:items-center md:pt-0" style={{ "--step": `${length * 100}svh` } as React.CSSProperties}>
            <div className={cn("transition-opacity duration-300 motion-reduce:transition-none", i !== active && "opacity-60")}>
              <h2 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">{step.title}</h2>
              <div className="mt-4 max-w-md text-lg leading-relaxed">{step.text}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
