"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FullCircleProps extends React.ComponentProps<"div"> {
  /** What goes around. It repeats as often as it fits, and always closes without a gap. */
  text: string;
  /** Goes between the end of the text and its next start. */
  between?: string;
  /** Pixels from edge to edge. */
  size?: number;
  /** Size of the letters, in pixels. */
  letters?: number;
  /** Seconds for one slow turn. 0 leaves it standing until the page moves. */
  turn?: number;
  /** Rolls with the page, the way a wheel would: one full turn for every circumference you scroll. */
  roll?: boolean;
}

/** Roughly how wide a letter is, in ems. The ring takes up what is left over by spacing the letters. */
const width = (text: string) => [...text].reduce((sum, one) => sum + (/[ilj.,'’:;|!·•]/.test(one) ? 0.28 : /[\sftrI1()-]/.test(one) ? 0.36 : /[mwMW@]/.test(one) ? 0.88 : /[A-Z0-9]/.test(one) ? 0.68 : 0.56), 0);

/** Words set in a ring, around whatever you put in the middle. */
export function FullCircle({ ref, text, between = " • ", size = 176, letters = 14, turn = 24, roll = true, className, style, children, ...props }: FullCircleProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const ring = React.useRef<SVGSVGElement>(null);
  const path = React.useId();

  // Everything inside is drawn at its real size, so a bigger ring has room for more words, not for bigger ones.
  const radius = size / 2 - letters * 1.35;
  const around = 2 * Math.PI * radius;
  const once = text + between;
  const times = Math.max(1, Math.round(around / (width(once) * letters * 1.06)));

  React.useEffect(() => {
    const [node, wheel] = [root.current!, ring.current!];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const slow = turn ? wheel.animate({ rotate: ["0deg", "360deg"] }, { duration: turn * 1000, iterations: Infinity }) : null;
    let [seen, over, frame, rate, last] = [false, false, 0, 1, 0];

    // It comes to rest while you read it, and picks up again when you leave.
    const ease = (now: number) => {
      const to = over ? 0 : 1;
      rate += (to - rate) * (1 - Math.exp(-Math.min(64, now - last) / 220));
      last = now;
      if (Math.abs(to - rate) < 0.01) rate = to;
      if (slow) slow.playbackRate = rate;
      frame = rate === to ? 0 : requestAnimationFrame(ease);
    };
    const sync = () => {
      if (!slow) return;
      if (calm.matches) slow.cancel();
      else if (seen && !document.hidden) slow.play();
      else slow.pause();
    };
    const hover = (event: Event) => {
      over = event.type === "pointerenter" || event.type === "focusin";
      if (frame || !slow) return;
      last = performance.now();
      frame = requestAnimationFrame(ease);
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      sync();
    });
    watch.observe(node);

    const tops = new WeakMap<Node, number>();
    let angle = 0;
    const scroll = (event: Event) => {
      const at = event.target as Node;
      if (!at.contains(node)) return;
      const top = at instanceof Element ? at.scrollTop : window.scrollY;
      const by = top - (tops.get(at) ?? top);
      tops.set(at, top);
      if (!roll || calm.matches || !seen) return;
      angle += (by / (size / 2)) * (180 / Math.PI);
      wheel.parentElement!.style.rotate = `${angle.toFixed(2)}deg`;
    };
    tops.set(document, window.scrollY);
    const events = ["pointerenter", "pointerleave", "focusin", "focusout"];
    events.forEach((name) => node.addEventListener(name, hover));
    // Caught on the way down, so it works in any box that scrolls and not only on the page itself.
    document.addEventListener("scroll", scroll, { capture: true, passive: true });
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      slow?.cancel();
      watch.disconnect();
      events.forEach((name) => node.removeEventListener(name, hover));
      document.removeEventListener("scroll", scroll, { capture: true });
      document.removeEventListener("visibilitychange", sync);
      calm.removeEventListener("change", sync);
    };
  }, [turn, roll, size]);

  return (
    <div ref={root} className={cn("relative grid shrink-0 place-items-center rounded-full font-medium", className)} style={{ width: size, height: size, ...style }} {...props}>
      <span className="sr-only">{text}</span>
      {/* The corners of a turning square would stick out and make the page scroll sideways, so the round one clips them. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 overflow-clip rounded-full select-none">
        <span className="absolute inset-0">
          <svg ref={ring} viewBox={`0 0 ${size} ${size}`} className="size-full fill-current" style={{ fontSize: letters }}>
            <path id={path} fill="none" d={`M${size / 2} ${size / 2 - radius}a${radius} ${radius} 0 1 1 0 ${radius * 2}a${radius} ${radius} 0 1 1 0 ${-radius * 2}`} />
            <text textLength={around}>
              <textPath href={`#${path}`} textLength={around} xmlSpace="preserve">
                {once.repeat(times)}
              </textPath>
            </text>
          </svg>
        </span>
      </span>
      {children}
    </div>
  );
}
