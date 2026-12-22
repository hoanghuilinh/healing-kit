"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface RouteLineStop {
  /** Short line over the title, such as a day, a year or a step. */
  note?: string;
  title: string;
  text: React.ReactNode;
  /** Picture or any element. It gains its color when the line arrives. */
  visual?: React.ReactNode;
}

export interface RouteLineProps extends Omit<React.ComponentProps<"div">, "children"> {
  stops: RouteLineStop[];
  /** Any CSS color for the part already traveled. */
  color?: string;
  /** Thickness of the line, in pixels. */
  thickness?: number;
  /** How far the road swings to each side. 0 is a straight line. */
  swing?: number;
  /** Where on the screen the line has got to, from 0 at the top to 1 at the bottom. */
  lead?: number;
}

type Point = [x: number, y: number];

/** A winding road between stops. It is drawn as you scroll, and each stop comes to life when the line gets there. */
export function RouteLine({ stops, color = "var(--primary)", thickness = 4, swing = 1, lead = 0.6, className, ref, ...props }: RouteLineProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const drawn = React.useRef<SVGSVGElement>(null);
  const traveler = React.useRef<HTMLSpanElement>(null);
  const [points, setPoints] = React.useState<Point[]>([]);
  const [reached, setReached] = React.useState(0);

  // The road goes through the dots, wherever the text has pushed them.
  React.useLayoutEffect(() => {
    const node = root.current!;
    const measure = () => {
      const box = node.getBoundingClientRect();
      const next = Array.from(node.querySelectorAll("[data-stop]"), (dot): Point => {
        const at = dot.getBoundingClientRect();
        return [Math.round(at.left - box.left + at.width / 2), Math.round(at.top - box.top + at.height / 2)];
      });
      setPoints((old) => (String(old) === String(next) ? old : next));
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    return () => resize.disconnect();
  }, [stops.length, swing]);

  React.useEffect(() => {
    if (points.length < 2) return;
    const [node, line, dot] = [root.current!, drawn.current!, traveler.current!];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = false;
    const paint = () => {
      frame = 0;
      const [first, last] = [points[0][1], points.at(-1)![1]];
      const y = still.matches ? last : Math.min(last, Math.max(first, window.innerHeight * lead - node.getBoundingClientRect().top));
      line.style.clipPath = `inset(0 -100vw calc(100% - ${y.toFixed(1)}px) -100vw)`;
      dot.style.transform = `translate(${along(points, y).toFixed(1)}px, ${y.toFixed(1)}px)`;
      setReached(points.filter((point) => point[1] <= y + 1).length);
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
    still.addEventListener("change", ask);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      still.removeEventListener("change", ask);
    };
  }, [points, lead]);

  const road = points.map(([x, y], i) => (i ? `C${points[i - 1][0]} ${(points[i - 1][1] + y) / 2} ${x} ${(points[i - 1][1] + y) / 2} ${x} ${y}` : `M${x} ${y}`)).join("");
  const line = { d: road, fill: "none", strokeWidth: thickness, strokeLinecap: "round" } as const;

  return (
    <div ref={root} className={cn("relative isolate", className)} {...props}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <svg className="absolute inset-0 size-full overflow-visible">
          <path {...line} className="stroke-border" />
        </svg>
        <svg ref={drawn} className="absolute inset-0 size-full overflow-visible" style={{ clipPath: "inset(0 0 100% 0)" }}>
          <path {...line} stroke={color} />
        </svg>
        <span ref={traveler} className={cn("absolute top-0 left-0 transition-opacity motion-reduce:hidden", (!points.length || reached === stops.length) && "opacity-0")}>
          <span className="absolute size-4 -translate-1/2 rounded-full border-2 border-background" style={{ background: color }} />
        </span>
      </div>
      <ol className="flex flex-col gap-20 md:gap-32">
        {stops.map((stop, i) => (
          <li key={i} className="grid grid-cols-[2.5rem_1fr] gap-x-4 md:grid-cols-[1fr_9rem_1fr] md:items-center md:gap-x-6">
            <span aria-hidden className="col-start-1 row-start-1 flex justify-center pt-1 md:col-start-2 md:pt-0">
              <span
                data-stop
                className="grid size-6 place-items-center rounded-full border-2 bg-background transition-[border-color] duration-300 motion-reduce:transition-none max-md:translate-x-(--near) md:translate-x-(--far)"
                style={{ "--far": `${(i % 2 ? 3.2 : -3.2) * swing}rem`, "--near": `${(i % 2 ? 0.45 : -0.45) * swing}rem`, borderColor: i < reached ? color : undefined } as React.CSSProperties}
              >
                <span className={cn("size-2.5 rounded-full transition-[scale] duration-500 ease-[cubic-bezier(0.3,1.8,0.5,1)] motion-reduce:transition-none", i >= reached && "scale-0")} style={{ background: color }} />
              </span>
            </span>
            <div className={cn("col-start-2 row-start-1", i % 2 ? "md:col-start-1 md:justify-self-end" : "md:col-start-3")}>
              <div className="max-w-sm">
                {stop.note && <p className="text-sm font-medium text-muted-foreground">{stop.note}</p>}
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-balance md:text-3xl">{stop.title}</h2>
                <div className="mt-3 text-base leading-relaxed text-pretty">{stop.text}</div>
              </div>
            </div>
            {stop.visual && (
              <div className={cn("col-start-2 row-start-2 mt-6 md:row-start-1 md:mt-0", i % 2 ? "md:col-start-3" : "md:col-start-1")}>
                <div
                  className={cn(
                    "aspect-4/3 overflow-hidden rounded-2xl bg-muted transition-[filter,opacity] duration-1000 *:size-full *:object-cover motion-reduce:transition-none",
                    i >= reached && "opacity-55 grayscale",
                  )}
                >
                  {stop.visual}
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Where the road is, left to right, at a given height. Each bend is a curve that leaves and arrives straight down. */
function along(points: Point[], y: number) {
  const i = Math.min(points.length - 2, Math.max(0, points.findLastIndex((point) => point[1] <= y)));
  const [[x0, y0], [x1, y1]] = [points[i], points[i + 1]];
  let [low, high] = [0, 1];
  for (let step = 0; step < 14; step++) {
    const t = (low + high) / 2;
    if (1.5 * t - 1.5 * t * t + t * t * t < (y - y0) / (y1 - y0 || 1)) low = t;
    else high = t;
  }
  return x0 + (x1 - x0) * (3 * low * low - 2 * low * low * low);
}
