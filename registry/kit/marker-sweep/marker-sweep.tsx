"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface MarkerSweepProps extends React.ComponentProps<"mark"> {
  /** Any CSS color. It is thinned so the words stay readable in light and dark. */
  color?: string;
  /** A wide marker or a line under the words. */
  shape?: "marker" | "underline";
  /** How fast the pen moves, in pixels per second. */
  speed?: number;
  /** Milliseconds to wait once the words are on screen. */
  delay?: number;
}

/** A marker pen for words that matter. It draws in reading order, line after line, once the words are on screen. */
export function MarkerSweep({ color = "#ffc21a", shape = "marker", speed = 900, delay = 200, className, style, ref, ...props }: MarkerSweepProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [time, setTime] = React.useState<number | null>(null);

  React.useEffect(() => {
    const node = root.current!;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // The words may wrap, so the pen's path is every line put end to end.
        const path = Array.from(node.getClientRects()).reduce((sum, line) => sum + line.width, 0);
        setTime(Math.max(250, (path / speed) * 1000));
        seen.disconnect();
      },
      { threshold: 0.6 },
    );
    seen.observe(node);
    return () => seen.disconnect();
  }, [speed]);

  const ink = `color-mix(in oklab, ${color} var(--ink), transparent)`;
  return (
    <mark
      ref={root}
      className={cn(
        "bg-transparent bg-no-repeat text-inherit transition-[background-size] ease-[cubic-bezier(0.45,0.05,0.35,1)] [--ink:75%] motion-reduce:transition-none dark:[--ink:45%]",
        // One background runs through all the lines, which is what makes the pen go line by line.
        "box-decoration-slice",
        shape === "marker" ? "rounded-[0.2em_0.45em_0.25em_0.4em] px-[0.12em]" : "pb-[0.06em]",
        className,
      )}
      style={{
        backgroundImage: shape === "marker" ? `linear-gradient(100deg, ${ink}, color-mix(in oklab, ${color} calc(var(--ink) * 0.8), transparent) 40%, ${ink})` : `linear-gradient(${color}, ${color})`,
        backgroundPosition: shape === "marker" ? "0 60%" : "0 100%",
        backgroundSize: `${time === null ? 0 : 100}% ${shape === "marker" ? "88%" : "0.12em"}`,
        transitionDuration: `${time ?? 0}ms`,
        transitionDelay: `${time === null ? 0 : delay}ms`,
        ...style,
      }}
      {...props}
    />
  );
}
