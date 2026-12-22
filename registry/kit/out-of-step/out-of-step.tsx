"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface StepPicture {
  src: string;
  alt: string;
  href?: string;
  /** Which part stays in view when the picture is cut, such as "50% 20%". */
  focus?: string;
}

export interface OutOfStepProps extends React.ComponentProps<"ul"> {
  pictures: StepPicture[];
  /** Columns on a wide screen. Narrow ones get two. */
  columns?: number;
  /** The furthest a column may fall behind, in pixels. */
  lag?: number;
  /** Milliseconds until everyone is back in line. */
  settle?: number;
  /** Pixels between pictures. */
  gap?: number;
  /** Width divided by height. */
  ratio?: number;
}

/** How much of your scroll each column misses. Neighbors differ, so the grid comes apart and not just down. */
const SHARE = [0.16, 0.62, 0.34, 0.8, 0.48, 0.7];

/** A photo grid whose columns each keep their own pace while you scroll. Stop, and they fall back in line one by one. */
export function OutOfStep({ ref, pictures, columns = 4, lag = 110, settle = 700, gap = 12, ratio = 0.8, className, style, ...props }: OutOfStepProps) {
  const list = React.useRef<HTMLUListElement>(null);
  React.useImperativeHandle(ref, () => list.current!);

  React.useEffect(() => {
    const node = list.current!;
    const items = Array.from(node.children) as HTMLElement[];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let [frame, last, y, seen] = [0, 0, window.scrollY, false];
    let lanes: { at: number; speed: number }[] = [];

    const count = () => {
      const many = getComputedStyle(node).gridTemplateColumns.split(" ").length;
      if (many !== lanes.length) lanes = Array.from({ length: many }, () => ({ at: 0, speed: 0 }));
    };
    const step = (now: number) => {
      const whole = Math.min(0.5, Math.max(0, now - last) / 1000);
      last = now;
      const moved = window.scrollY - y;
      y = window.scrollY;
      let busy = false;
      lanes.forEach((lane, i) => {
        const share = SHARE[i % SHARE.length];
        // Falls behind by its share of the scroll, less and less the further it already is.
        // Each has its own limit too, or a fast flick would put them all in line again.
        const limit = Math.max(1, (lag * share) / 0.8);
        lane.at += moved * share * Math.max(0, 1 - Math.abs(lane.at) / limit);
        lane.at = Math.min(limit, Math.max(-limit, lane.at));
        // The laziest column also takes the longest to come back.
        const pull = 1 / ((settle / 1000 / 4.6) * (0.65 + share * 0.7));
        for (let left = whole; left > 0; left -= 0.016) {
          const by = Math.min(left, 0.016);
          lane.speed += (-pull * pull * lane.at - 1.7 * pull * lane.speed) * by;
          lane.at += lane.speed * by;
        }
        if (Math.abs(lane.at) > 0.1 || Math.abs(lane.speed) > 1) busy = true;
        else [lane.at, lane.speed] = [0, 0];
      });
      items.forEach((item, i) => (item.style.translate = lanes[i % lanes.length].at ? `0 ${lanes[i % lanes.length].at.toFixed(2)}px` : ""));
      frame = busy ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!seen || calm.matches) return void (y = window.scrollY);
      if (frame) return;
      last = performance.now() - 16;
      frame = requestAnimationFrame(step);
    };
    count();
    const resize = new ResizeObserver(count);
    resize.observe(node);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      y = window.scrollY;
    });
    watch.observe(node);
    window.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      items.forEach((item) => (item.style.translate = ""));
      resize.disconnect();
      watch.disconnect();
      window.removeEventListener("scroll", wake);
    };
  }, [pictures, lag, settle]);

  return (
    <div className="@container">
      <ul
        ref={list}
        className={cn("grid grid-cols-2 overflow-clip @2xl:grid-cols-(--lanes)", className)}
        style={{ "--lanes": `repeat(${columns}, minmax(0, 1fr))`, gap, ...style } as React.CSSProperties}
        {...props}
      >
        {pictures.map(({ src, alt, href, focus }, i) => {
          const image = <img src={src} alt={alt} loading={i < columns ? "eager" : "lazy"} className="size-full object-cover transition-[scale] duration-700 ease-out group-hover:scale-104 motion-reduce:transition-none" style={{ objectPosition: focus }} />;
          const shape = "group block overflow-hidden rounded-xl bg-muted";
          return (
            <li key={i} className="will-change-[translate]" style={{ aspectRatio: ratio }}>
              {href ? (
                <a href={href} className={cn(shape, "size-full outline-offset-2 outline-ring focus-visible:outline-3")}>
                  {image}
                </a>
              ) : (
                <div className={cn(shape, "size-full")}>{image}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
