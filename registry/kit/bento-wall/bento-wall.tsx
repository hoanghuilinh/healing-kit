"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface BentoWallItem {
  title: string;
  text?: React.ReactNode;
  /** Picture, chart or any element. It fills the tile behind the words. */
  visual?: React.ReactNode;
  /** Room it takes when there is space. */
  size?: "small" | "wide" | "tall" | "large";
  /** Put light words on a dark picture, or the other way round. */
  tone?: "plain" | "light" | "dark";
  href?: string;
}

export interface BentoWallProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title?: React.ReactNode;
  items: BentoWallItem[];
  /** Space between tiles, in pixels. */
  gap?: number;
  /** Corner size, in pixels. */
  radius?: number;
  /** Height of one row, in rem. */
  row?: number;
}

const SPAN = {
  small: "",
  wide: "@lg:col-span-2",
  tall: "@lg:row-span-2",
  large: "@lg:col-span-2 @lg:row-span-2",
};

/** Features on a wall of tiles. Rows close up on their own, and the last row never ends in a hole. */
export function BentoWall({ title, items, gap = 12, radius = 28, row = 15, className, ...props }: BentoWallProps) {
  const wall = React.useRef<HTMLUListElement>(null);

  // Dense packing fills holes in the middle. What is left over at the end goes to the last tile that can reach it.
  React.useLayoutEffect(() => {
    const node = wall.current!;
    const settle = () => {
      const tiles = Array.from(node.children) as HTMLElement[];
      tiles.forEach((tile) => (tile.style.gridColumnEnd = ""));
      const edge = node.getBoundingClientRect();
      const boxes = tiles.map((tile) => tile.getBoundingClientRect());
      const floor = Math.max(...boxes.map((box) => box.bottom));
      const columns = getComputedStyle(node).gridTemplateColumns.split(" ").length;
      const cell = (edge.width - gap * (columns - 1)) / columns;
      const reach = boxes.reduce((best, box, i) => (floor - box.bottom < 2 && (best < 0 || box.right > boxes[best].right) ? i : best), -1);
      const spare = Math.round((edge.right - boxes[reach].right) / (cell + gap));
      if (spare > 0) tiles[reach].style.gridColumnEnd = `span ${Math.round((boxes[reach].width + gap) / (cell + gap)) + spare}`;
    };
    settle();
    let width = node.clientWidth;
    const resize = new ResizeObserver(() => {
      if (node.clientWidth === width) return;
      width = node.clientWidth;
      settle();
    });
    resize.observe(node);
    return () => resize.disconnect();
  }, [items, gap, row]);

  return (
    <section className={cn("@container w-full", className)} {...props}>
      {title && <h2 className="mb-8 max-w-[18ch] text-4xl font-semibold tracking-tight text-balance @3xl:text-5xl">{title}</h2>}
      <ul ref={wall} className="grid grid-flow-row-dense grid-cols-1 @lg:grid-cols-2 @4xl:grid-cols-4" style={{ gap, gridAutoRows: `minmax(${row}rem, auto)` }}>
        {items.map(({ title: name, text, visual, size = "small", tone = "plain", href }) => {
          const Tag = href ? "a" : "div";
          return (
            <li key={name} className={cn("min-w-0", SPAN[size])}>
              <Tag
                href={href}
                className={cn(
                  "group relative isolate flex size-full flex-col justify-end overflow-hidden p-6 outline-none focus-visible:ring-4 focus-visible:ring-ring",
                  tone === "plain" && "bg-muted text-foreground",
                  tone === "light" && "bg-neutral-900 text-white",
                  tone === "dark" && "bg-neutral-100 text-neutral-900",
                )}
                style={{ borderRadius: radius }}
              >
                {visual && (
                  <div aria-hidden className={cn("*:object-cover", tone === "plain" ? "-mx-6 -mt-6 mb-5 min-h-0 flex-1 overflow-hidden" : "absolute inset-0 -z-10 *:size-full *:transition-[scale] *:duration-700 *:ease-out group-hover:*:scale-104 motion-reduce:*:transition-none")}>
                    {visual}
                  </div>
                )}
                {tone !== "plain" && <div aria-hidden className={cn("absolute inset-x-0 bottom-0 -z-10 h-3/4 bg-linear-to-t to-transparent", tone === "light" ? "from-black/80" : "from-white via-white/75")} />}
                <h3 className="text-xl font-semibold tracking-tight text-balance">{name}</h3>
                {text && <p className={cn("mt-1.5 text-pretty", tone === "plain" && "text-foreground/75")}>{text}</p>}
              </Tag>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
