"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface PaperValleyProps extends React.ComponentProps<"section"> {
  /** Four colors: sky, sun, the furthest hill and the nearest one. */
  colors?: string[];
  /** Sheets of paper, from 3 to 8. */
  sheets?: number;
  /** How far the sheets drift apart as you scroll. */
  depth?: number;
  /** Any number. Each one cuts a different valley. */
  seed?: number;
  /** Little trees along the ridges. */
  trees?: boolean;
}

const DEFAULT_COLORS = ["#f6dcc0", "#f08a5b", "#e3b49c", "#1f3d3b"];
const [WIDE, TALL] = [1600, 520];

/** Same number in, same number out, so the server and the browser cut the same hills. */
const pick = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function cut(seed: number, i: number, count: number, trees: boolean) {
  const near = i / (count - 1);
  const base = 120 + near * 285;
  const swing = 74 - near * 26;
  const [a, b, c] = [pick(seed + i * 3.1) * 6.28, pick(seed + i * 5.7) * 6.28, pick(seed + i * 7.3) * 6.28];
  const ridge = (x: number) => base - swing * Math.sin(x * 0.0031 * (1.25 - near * 0.4) + a) - swing * 0.45 * Math.sin(x * 0.0083 + b) - swing * 0.1 * Math.sin(x * 0.027 + c);
  let path = `M0 ${TALL}V${ridge(0).toFixed(1)}`;
  for (let x = 20; x <= WIDE; x += 20) path += `L${x} ${ridge(x).toFixed(1)}`;
  path += `V${TALL}Z`;
  if (!trees || near < 0.3) return path;
  // Trees stand in groups. Alone they look like fence posts.
  const groups = 3 + Math.round(pick(seed + i) * 2);
  for (let g = 0; g < groups; g++) {
    const middle = pick(seed + i * 11 + g * 3.3) * WIDE;
    const many = 3 + Math.floor(pick(seed + g * 9.1 + i) * 5);
    for (let n = 0; n < many; n++) {
      const x = middle + (n - many / 2) * (15 + near * 15) + pick(seed + n * 2.7 + g) * 10;
      const h = (30 + pick(seed + n * 4.9 + g * 7 + i) * 34) * (0.5 + near * 0.9);
      const y = ridge(x) + 5;
      path += `M${(x - h * 0.24).toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${(y - h).toFixed(1)}L${(x + h * 0.24).toFixed(1)} ${y.toFixed(1)}Z`;
    }
  }
  return path;
}

/** A valley cut from sheets of paper. Your words stand among the hills, and set behind them as you scroll. */
export function PaperValley({ ref, colors = DEFAULT_COLORS, sheets = 6, depth = 1, seed = 4, trees = true, className, style, children, ...props }: PaperValleyProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [sky, sun, far, near] = colors;
  const count = Math.max(3, Math.min(8, Math.round(sheets)));

  React.useEffect(() => {
    const node = root.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const parts = [...node.querySelectorAll<HTMLElement>("[data-far]")];
    const lean = { now: 0, goal: 0 };
    let frame = 0;
    let seen = false;
    const paint = () => {
      frame = 0;
      const height = node.offsetHeight;
      const gone = Math.min(height, Math.max(0, -node.getBoundingClientRect().top));
      lean.now += (lean.goal - lean.now) * 0.09;
      for (const part of parts) {
        const away = Number(part.dataset.far);
        const [x, y] = calm.matches ? [0, 0] : [lean.now * (1 - away) * -26, gone * away * 0.9 * depth];
        part.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      }
      if (Math.abs(lean.goal - lean.now) > 0.002) ask();
    };
    const ask = () => {
      if (seen) frame ||= requestAnimationFrame(paint);
    };
    const point = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || calm.matches) return;
      lean.goal = ((event.clientX - node.getBoundingClientRect().left) / node.offsetWidth) * 2 - 1;
      ask();
    };
    const leave = () => {
      lean.goal = 0;
      ask();
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      ask();
    });
    watch.observe(node);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    calm.addEventListener("change", ask);
    node.addEventListener("pointermove", point);
    node.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      calm.removeEventListener("change", ask);
      node.removeEventListener("pointermove", point);
      node.removeEventListener("pointerleave", leave);
    };
  }, [depth, count]);

  const rise = "motion-safe:animate-[paper-rise_1.1s_cubic-bezier(0.2,0.9,0.3,1)_backwards]";
  return (
    <section ref={root} className={cn("relative isolate overflow-clip", className)} style={{ background: `linear-gradient(${sky} 30%, color-mix(in oklab, ${sky} 70%, ${sun}))`, ...style }} {...props}>
      <style href="paper-valley" precedence="default">
        {`@keyframes paper-rise { from { transform: translateY(38%); } }`}
      </style>
      <div aria-hidden data-far="0.95" className="absolute inset-0 -z-10">
        <span className={cn("absolute top-[36%] left-[60%] md:top-[26%] md:left-[70%] size-[clamp(6rem,17vmin,11rem)] rounded-full", rise)} style={{ background: sun, boxShadow: `0 0 0 1.6rem color-mix(in oklab, ${sun} 16%, transparent), 0 0 0 4rem color-mix(in oklab, ${sun} 9%, transparent)` }} />
      </div>
      <div data-far="0.86" className="relative">
        {children}
      </div>
      {Array.from({ length: count }, (_, i) => {
        const close = i / (count - 1);
        return (
          <div
            key={i}
            aria-hidden
            data-far={(0.5 * (1 - close)).toFixed(3)}
            // The furthest sheet stands behind the words. The rest are in front of them.
            className={cn("pointer-events-none absolute -inset-x-10 bottom-0 h-[56%] will-change-transform", i === 0 && "-z-10")}
          >
            <svg viewBox={`0 0 ${WIDE} ${TALL}`} preserveAspectRatio="xMidYMax slice" className={cn("size-full overflow-visible", rise)} style={{ animationDelay: `${i * 70}ms`, filter: `drop-shadow(0 -2px 5px color-mix(in oklab, ${near} 34%, transparent))` }}>
              <path d={cut(seed, i, count, trees)} style={{ fill: `color-mix(in oklab, ${near} ${Math.round(close ** 1.15 * 100)}%, ${far})` }} />
            </svg>
          </div>
        );
      })}
    </section>
  );
}
