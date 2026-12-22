"use client";

import * as React from "react";
import { ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface WrongTurnPageProps extends Omit<React.ComponentProps<"main">, "title"> {
  title?: string;
  text?: string;
  /** The address that was not found. The closest pages come first. Leave it out to read it from the address bar. */
  path?: string;
  /** Pages worth offering. The three closest to `path` show. */
  pages: { href: string; title: string; text?: string }[];
  /** A bright picture. It lies in the dark until the light falls on it. */
  image: string;
  /** Width of the light, in pixels. */
  light?: number;
  /** How dark it is around the light, from 0 to 1. */
  dark?: number;
  /** Small words hidden in the dark. Only for fun, so screen readers skip them. */
  whispers?: { text: string; x: number; y: number }[];
  /** Moths that follow the light. */
  moths?: number;
}

/** How many letters to change to get from one word to the other. */
function apart(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** 0 for the same address, 1 for nothing in common. Compares piece by piece, so a moved page is still found. */
function distance(path: string, href: string) {
  const cut = (value: string) => value.toLowerCase().split(/[/#?\-_.]+/).filter(Boolean);
  const [mine, theirs] = [cut(path), cut(href)];
  if (!mine.length || !theirs.length) return 1;
  const best = mine.map((one) => Math.min(...theirs.map((other) => apart(one, other) / Math.max(one.length, other.length))));
  return best.reduce((sum, one) => sum + one, 0) / best.length;
}

const nothing = () => () => {};

/** A 404 page in the dark. Your pointer is the light, and the pages you probably meant are already found. */
export function WrongTurnPage({ ref, title = "You walked off the map", text = "There is no page at this address. It may have moved, or never was.", path, pages, image, light = 420, dark = 0.94, whispers = [], moths = 5, className, style, ...props }: WrongTurnPageProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const read = React.useSyncExternalStore(nothing, () => window.location.pathname, () => "");
  const lost = path ?? read;
  const found = [...pages].map((page) => ({ page, far: distance(lost, page.href) })).sort((a, b) => a.far - b.far).slice(0, 3);
  const sure = found.length > 0 && found[0].far < 0.45;

  React.useEffect(() => {
    const host = root.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wings = Array.from(host.querySelectorAll<HTMLElement>("[data-moth]"));
    const fly = wings.map((_, i) => ({ x: 0.7, y: 0.4, vx: 0, vy: 0, turn: i * 1.7, pace: 0.9 + ((i * 37) % 10) / 14 }));
    let [x, y] = [0.72, 0.42];
    let goal: { x: number; y: number } | null = null;
    let frame = 0;
    let last = 0;
    let clock = 0;

    const put = () => {
      host.style.setProperty("--x", `${(x * 100).toFixed(2)}%`);
      host.style.setProperty("--y", `${(y * 100).toFixed(2)}%`);
    };
    const step = (now: number) => {
      const by = Math.min(1000, now - last) / 1000;
      const steps = Math.ceil(by / 0.02);
      last = now;
      clock += by;
      // Until a pointer comes, the light looks around by itself.
      const to = goal ?? { x: 0.66 + Math.sin(clock * 0.37) * 0.24, y: 0.42 + Math.sin(clock * 0.53 + 1) * 0.2 };
      const ease = 1 - Math.exp(-by * (goal ? 9 : 1.6));
      x += (to.x - x) * ease;
      y += (to.y - y) * ease;
      put();
      const [w, h] = [host.clientWidth, host.clientHeight];
      fly.forEach((moth, i) => {
        moth.turn += by * (1.6 + moth.pace * 1.8);
        // Each one circles the light on its own wobbly path, and is a little late.
        const far = light * (0.13 + 0.05 * Math.sin(moth.turn * 0.7 + i * 2));
        const [tx, ty] = [x * w + Math.cos(moth.turn + i) * far, y * h + Math.sin(moth.turn * 1.3 + i * 2) * far * 0.8];
        for (let k = 0; k < steps; k++) {
          moth.vx += ((tx - moth.x * w) * 9 - moth.vx * 3.4) * (by / steps) * moth.pace;
          moth.vy += ((ty - moth.y * h) * 9 - moth.vy * 3.4) * (by / steps) * moth.pace;
          moth.x += (moth.vx * (by / steps)) / w;
          moth.y += (moth.vy * (by / steps)) / h;
        }
        const lean = Math.max(-50, Math.min(50, moth.vx / 5));
        wings[i].style.transform = `translate(${(moth.x * w).toFixed(1)}px, ${(moth.y * h).toFixed(1)}px) rotate(${lean.toFixed(1)}deg)`;
        wings[i].style.setProperty("--flap", (0.35 + 0.65 * Math.abs(Math.sin(clock * (15 + moth.pace * 4) + i))).toFixed(2));
      });
      frame = requestAnimationFrame(step);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    let seen = false;
    const sync = () => {
      stop();
      if (!seen || document.hidden) return;
      if (calm.matches) return put();
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      sync();
    });
    const move = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      goal = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
      // With less motion the light still follows the hand, and nothing else moves.
      if (!calm.matches) return;
      ({ x, y } = goal);
      put();
    };
    const leave = () => (goal = null);
    watch.observe(host);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", move);
    host.addEventListener("pointerleave", leave);
    calm.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      watch.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", move);
      host.removeEventListener("pointerleave", leave);
      calm.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [light, moths]);

  return (
    <main ref={root} className={cn("relative isolate flex min-h-svh flex-col justify-end overflow-hidden bg-[#070a14] text-white", className)} style={{ "--x": "72%", "--y": "42%", "--light": `${light / 2}px`, "--dark": dark, ...style } as React.CSSProperties} {...props}>
      <img src={image} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-20">
        {whispers.map((one) => (
          <span key={one.text} className="absolute text-lg font-medium whitespace-nowrap text-white/90 [text-shadow:0_1px_12px_#0009]" style={{ left: `${one.x * 100}%`, top: `${one.y * 100}%` }}>
            {one.text}
          </span>
        ))}
      </div>
      {/* The dark, with a warm hole in it. */}
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: "radial-gradient(circle var(--light) at var(--x) var(--y), #ffdf9a38, #ffdf9a12 40%, rgb(7 10 20 / calc(var(--dark) * 0.12)) 62%, rgb(7 10 20 / calc(var(--dark) * 0.72)) 86%, rgb(7 10 20 / var(--dark)) 100%)" }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden motion-reduce:hidden">
        {Array.from({ length: moths }, (_, i) => (
          <span key={i} data-moth className="absolute top-0 left-0" style={{ transform: "translate(70vw, 40svh)" }}>
            {[1, -1].map((side) => (
              <span key={side} className="absolute h-2.5 w-2 origin-left bg-[#fff3d6]" style={{ transform: `scaleX(calc(${side} * var(--flap, 1)))`, clipPath: "polygon(0 35%, 70% 0, 100% 25%, 65% 55%, 80% 100%, 25% 90%, 0 65%)", opacity: 0.9 }} />
            ))}
          </span>
        ))}
      </div>
      {/* Behind the words it is always dark enough to read. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#070a14] from-15% via-[#070a14]/75 via-65% to-transparent to-85% md:bg-[radial-gradient(ellipse_52%_75%_at_12%_78%,#070a14f2_35%,transparent),linear-gradient(to_top,#070a14_12%,transparent_45%)]" />
      <div className="mx-auto w-full max-w-6xl px-6 pt-40 pb-10 md:px-10 md:pb-14">
        <h1 className="max-w-[14ch] text-5xl leading-[1.02] font-semibold tracking-tight text-balance md:text-7xl">{title}</h1>
        <p className="mt-5 max-w-[46ch] text-lg leading-7 text-pretty text-white/80">{text}</p>
        <h2 className="mt-10 mb-3 text-sm font-medium text-white/75">{sure ? "You probably meant" : "People usually look for"}</h2>
        <ul className="grid gap-2.5 md:grid-cols-3">
          {found.map(({ page }, i) => (
            <li key={page.href}>
              <a
                href={page.href}
                className={cn("group flex h-full min-h-16 items-center gap-4 rounded-2xl px-5 py-4 outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-white/70", sure && i === 0 ? "bg-white text-black hover:bg-white/90" : "bg-white/10 hover:bg-white/18")}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{page.title}</span>
                  {page.text && <span className={cn("mt-0.5 block text-sm leading-5", sure && i === 0 ? "text-black/70" : "text-white/75")}>{page.text}</span>}
                </span>
                <ArrowRightIcon size={20} aria-hidden className="shrink-0 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
