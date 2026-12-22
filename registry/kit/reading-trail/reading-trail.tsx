"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ReadingTrailItem {
  /** The id of the heading on the page. */
  id: string;
  title: string;
  /** 1 for a section, 2 for a part of it, and so on. */
  level?: number;
}

export interface ReadingTrailProps extends Omit<React.ComponentProps<"nav">, "children"> {
  items: ReadingTrailItem[];
  /** How far each level steps in, in pixels. */
  indent?: number;
  /** Space kept above a heading when you jump to it, in pixels. */
  offset?: number;
  /** Thickness of the trail, in pixels. */
  weight?: number;
}

/** Table of contents with a trail that bends with the levels and lights up the part you can see. */
export function ReadingTrail({ items, indent = 14, offset = 32, weight = 2, className, "aria-label": label = "On this page", ...props }: ReadingTrailProps) {
  const list = React.useRef<HTMLOListElement>(null);
  const [path, setPath] = React.useState({ d: "", ends: [] as [number, number][], total: 0, height: 0 });
  const [range, setRange] = React.useState<[number, number]>([0, 0]);

  // Draw one line down the list, stepping in and out with the levels.
  React.useEffect(() => {
    const node = list.current!;
    const measure = () => {
      const ruler = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const ends: [number, number][] = [];
      let d = "";
      Array.from(node.children).forEach((child, i) => {
        const row = child as HTMLElement;
        const x = ((items[i]?.level ?? 1) - 1) * indent + weight / 2;
        const top = row.offsetTop + 6;
        const bottom = row.offsetTop + row.offsetHeight - 6;
        d += i ? ` C ${d.split(" ").at(-2)} ${top - 4} ${x} ${top - 8} ${x} ${top}` : `M ${x} ${top}`;
        ruler.setAttribute("d", d);
        const start = ruler.getTotalLength();
        d += ` L ${x} ${bottom}`;
        ruler.setAttribute("d", d);
        ends.push([start, ruler.getTotalLength()]);
      });
      setPath({ d, ends, total: ends.at(-1)?.[1] ?? 0, height: node.offsetHeight });
    };
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    return () => resize.disconnect();
  }, [items, indent, weight]);

  React.useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      const tops = items.map(({ id }) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity);
      const inView = tops.map((top, i) => (top < window.innerHeight * 0.85 && (tops[i + 1] ?? Infinity) > offset + 8 ? i : -1)).filter((i) => i >= 0);
      if (!inView.length) return;
      setRange((now) => (now[0] === inView[0] && now[1] === inView.at(-1) ? now : [inView[0], inView.at(-1)!]));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(look);
    };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [items, offset]);

  const from = path.ends[range[0]]?.[0] ?? 0;
  const to = path.ends[range[1]]?.[1] ?? 0;

  return (
    <nav aria-label={label} className={cn("relative text-sm", className)} {...props}>
      <svg aria-hidden width={indent * 3 + weight} height={path.height} fill="none" strokeWidth={weight} strokeLinecap="round" className="pointer-events-none absolute top-0 left-0 overflow-visible">
        <path d={path.d} className="stroke-border" />
        <path
          d={path.d}
          className="stroke-primary transition-[stroke-dasharray,stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none"
          strokeDasharray={`${Math.max(0, to - from)} ${path.total + 1}`}
          strokeDashoffset={-from}
        />
      </svg>
      <ol ref={list} className="relative">
        {items.map(({ id, title, level = 1 }, i) => {
          const on = i >= range[0] && i <= range[1];
          return (
            <li key={id} style={{ paddingLeft: (level - 1) * indent + weight + 14 }}>
              <a
                href={`#${id}`}
                aria-current={i === range[0] ? "location" : undefined}
                onClick={(event) => {
                  const goal = document.getElementById(id);
                  if (!goal || event.metaKey || event.ctrlKey) return;
                  event.preventDefault();
                  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                  window.scrollTo({ top: goal.getBoundingClientRect().top + window.scrollY - offset, behavior: still ? "instant" : "smooth" });
                  window.history.replaceState(window.history.state, "", `#${id}`);
                  goal.setAttribute("tabindex", "-1");
                  goal.focus({ preventScroll: true });
                }}
                className={cn("block rounded-sm py-1.5 leading-snug outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", on ? "text-foreground" : "text-muted-foreground")}
              >
                {title}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
