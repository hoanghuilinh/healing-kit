"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SoftPressProps extends Omit<React.ComponentProps<"p">, "children"> {
  /** The words. A line break in the text breaks the line. */
  text: string;
  /** Weight at rest. The font must be a variable one, with a weight axis. */
  from?: number;
  /** Weight right under the pointer. */
  to?: number;
  /** How far the pointer reaches, in pixels. */
  reach?: number;
  /** A slow swell that runs through the words when nobody touches them. */
  swell?: boolean;
}

interface Letter {
  node: HTMLElement;
  x: number;
  y: number;
  line: number;
  /** How much wider the letter gets from the lightest to the heaviest. */
  more: number;
  now: number;
}

/** Words that swell under the pointer. Letters get heavier and push the others aside, and the lines never break anew. */
export function SoftPress({ ref, text, from = 300, to = 900, reach = 190, swell = true, className, ...props }: SoftPressProps) {
  const root = React.useRef<HTMLParagraphElement>(null);
  React.useImperativeHandle(ref, () => root.current!);

  React.useEffect(() => {
    const host = root.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let letters: Letter[] = [];
    let width = 0;
    let frame = 0;
    let last = 0;
    let seen = false;
    let clock = 0;
    let point: { x: number; y: number } | null = null;
    // Fades between the pointer and the swell, so one never cuts the other off.
    let hand = 0;

    const measure = () => {
      const nodes = Array.from(host.querySelectorAll<HTMLElement>("[data-letter]"));
      for (const node of nodes) node.style.cssText = "";
      const box = host.getBoundingClientRect();
      width = box.width;
      const thin = nodes.map((node) => node.getBoundingClientRect());
      // Each letter keeps the room it has at rest, and grows out of it.
      nodes.forEach((node, i) => {
        node.style.width = `${thin[i].width}px`;
        node.style.fontVariationSettings = `"wght" ${to}`;
      });
      const wide = nodes.map((node) => (node.firstElementChild as HTMLElement).getBoundingClientRect().width);
      let line = -1;
      let top = -Infinity;
      letters = nodes.map((node, i) => {
        node.style.fontVariationSettings = "";
        if (thin[i].top > top + thin[i].height / 2) {
          line++;
          top = thin[i].top;
        }
        return { node, line, x: thin[i].left + thin[i].width / 2 - box.left, y: thin[i].top + thin[i].height / 2 - box.top, more: wide[i] - thin[i].width, now: 0 };
      });
    };

    const paint = () => {
      for (let start = 0; start < letters.length; ) {
        let end = start;
        while (end < letters.length && letters[end].line === letters[start].line) end++;
        const row = letters.slice(start, end);
        const extra = row.reduce((sum, one) => sum + one.more * one.now, 0);
        // The line grows from the middle of the swelling, both ways.
        const mass = row.reduce((sum, one) => sum + one.now, 0);
        const middle = mass > 0.001 ? row.reduce((sum, one) => sum + one.x * one.now, 0) / mass : 0;
        const before = row.reduce((sum, one) => sum + (one.x < middle ? one.more * one.now : 0), 0);
        let push = -Math.min(before, extra);
        for (const one of row) {
          const grown = one.more * one.now;
          one.node.style.fontVariationSettings = `"wght" ${Math.round(from + (to - from) * one.now)}`;
          one.node.style.transform = `translateX(${push.toFixed(2)}px)`;
          push += grown;
        }
        start = end;
      }
    };

    const step = (time: number) => {
      const by = Math.min(1000, time - last) / 1000;
      last = time;
      clock += by;
      hand += ((point ? 1 : 0) - hand) * (1 - Math.exp(-by * 5));
      // The swell crosses in four seconds, then rests for two.
      const crest = ((clock % 6) / 4) * (width + reach * 2) - reach;
      let moving = Boolean(point) || (swell && seen);
      for (const one of letters) {
        const near = point ? Math.max(0, 1 - Math.hypot(one.x - point.x, (one.y - point.y) * 1.2) / reach) : 0;
        const wave = swell ? Math.max(0, 1 - Math.abs(one.x - crest) / reach) * 0.55 : 0;
        const goal = Math.max(near * near * (3 - 2 * near), wave * wave * (3 - 2 * wave) * (1 - hand));
        // Quick to swell, slow to settle, like something soft.
        one.now += (goal - one.now) * (1 - Math.exp(-by * (goal > one.now ? 14 : 4.5)));
        if (Math.abs(goal - one.now) > 0.002) moving = true;
        else one.now = goal;
      }
      paint();
      frame = moving && seen ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (frame || !seen || calm.matches || !letters.length) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      const near = x > -reach && y > -reach && x < box.width + reach && y < box.height + reach;
      point = near ? { x, y } : null;
      if (near) wake();
    };
    const leave = (event: PointerEvent) => {
      if (event.type !== "pointerup" || event.pointerType !== "mouse") point = null;
    };
    const settle = () => {
      if (calm.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        for (const one of letters) one.now = 0;
        paint();
      } else wake();
    };

    let ready = false;
    const resize = new ResizeObserver(() => {
      if (ready && Math.abs(host.clientWidth - width) > 0.5) measure();
    });
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    // Widths are only true once the font is there.
    let gone = false;
    document.fonts.ready.then(() => {
      if (gone) return;
      measure();
      ready = true;
      resize.observe(host);
      watch.observe(host);
    });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("pointerup", leave);
    window.addEventListener("pointercancel", leave);
    document.documentElement.addEventListener("pointerleave", leave);
    calm.addEventListener("change", settle);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", leave);
      window.removeEventListener("pointercancel", leave);
      document.documentElement.removeEventListener("pointerleave", leave);
      calm.removeEventListener("change", settle);
    };
  }, [text, from, to, reach, swell]);

  return (
    <p ref={root} className={cn("text-6xl leading-[1.05] tracking-tight", className)} {...props}>
      <span className="sr-only">{text}</span>
      <span aria-hidden style={{ fontVariationSettings: `"wght" ${from}` }}>
        {text.split("\n").map((line, l) => (
          <span key={l} className="block">
            {line.split(" ").map((word, w) => (
              <React.Fragment key={w}>
                {w > 0 && " "}
                <span className="inline-block whitespace-nowrap">
                  {Array.from(word).map((letter, i) => (
                    <span key={i} data-letter className="inline-block will-change-transform">
                      <span className="inline-block">{letter}</span>
                    </span>
                  ))}
                </span>
              </React.Fragment>
            ))}
          </span>
        ))}
      </span>
    </p>
  );
}
