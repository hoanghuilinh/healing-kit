"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface DeepEndProps extends React.ComponentProps<"section"> {
  /** The places you pass on the way down. `depth` is always in meters. */
  stops: { depth: number; title: React.ReactNode; text?: React.ReactNode }[];
  /** What the water is called, from this many meters on. */
  zones?: { from: number; name: string }[];
  unit?: "meters" | "feet";
  /** Under the number. */
  caption?: string;
  /** How many screens of scrolling there are from one stop to the next. */
  pace?: number;
  /** The paint on the card, six hex colors. */
  chips?: string[];
  /** Names the card, which is a button that shines a light on it. */
  lampLabel?: string;
  locale?: string;
}

const ZONES = [
  { from: 0, name: "Sunlight" },
  { from: 200, name: "Twilight" },
  { from: 1000, name: "Midnight" },
  { from: 4000, name: "The abyss" },
  { from: 6000, name: "The trenches" },
];
const CHIPS = ["#e4322f", "#f27a1a", "#f7c92e", "#39a45c", "#2673d8", "#8a4fc4"];

/** Light as red, green and blue, from 0 to 1. Clear water takes red within a few meters and blue last. */
type Light = [number, number, number];
const left = (depth: number): Light => [Math.exp(-0.35 * depth), 0.75 * Math.exp(-0.065 * depth) + 0.25 * Math.exp(-0.022 * depth), Math.exp(-0.018 * depth)];
const ink = (light: number[]) => `rgb(${light.map((one) => Math.round(255 * Math.min(1, one) ** (1 / 2.2))).join(" ")})`;
const paint = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const sea = (depth: number) => {
  const [red, green, blue] = left(depth);
  return ink([0.005 * red + 0.0003, 0.17 * green + 0.0005, 0.28 * blue + 0.0009]);
};
const between = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));

/** A way down through the sea. The water gets dark at the rate that water does, and takes the colors with it. */
export function DeepEnd({
  stops,
  zones = ZONES,
  unit = "meters",
  caption = `${unit} down`,
  pace = 1.3,
  chips = CHIPS,
  lampLabel = "Shine a light on the color card",
  locale = "en-US",
  className,
  children,
  ref,
  ...props
}: DeepEndProps) {
  const root = React.useRef<HTMLElement>(null);
  const water = React.useRef<HTMLDivElement>(null);
  const sheet = React.useRef<HTMLCanvasElement>(null);
  const line = React.useRef<HTMLDivElement>(null);
  const [lit, setLit] = React.useState(false);
  React.useImperativeHandle(ref, () => root.current!);
  const again = React.useRef<() => void>(undefined);
  const now = React.useEffectEvent(() => ({ lit, zones, chips: chips.map(paint), per: unit === "feet" ? 3.28084 : 1, locale }));

  React.useEffect(() => {
    const [host, pool, canvas, rope] = [root.current!, water.current!, sheet.current!, line.current!];
    const pen = canvas.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const [card, gauge, count, zone] = ["card", "gauge", "count", "zone"].map((name) => host.querySelector<HTMLElement>(`[data-${name}]`)!);
    const paints = [...card.querySelectorAll<HTMLElement>("[data-chip]")];

    /** One soft dot of light, drawn once and stamped from then on. */
    const glow = (color: string) => {
      const dot = document.createElement("canvas");
      dot.width = dot.height = 64;
      const soft = dot.getContext("2d")!;
      const fade = soft.createRadialGradient(32, 32, 0, 32, 32, 32);
      [[0, "ff"], [0.12, "b0"], [0.35, "38"], [1, "00"]].forEach(([at, alpha]) => fade.addColorStop(Number(at), color + alpha));
      soft.fillStyle = fade;
      soft.fillRect(0, 0, 64, 64);
      return dot;
    };
    const [spark, warm, dust] = [glow("#7fe9ff"), glow("#ffe7b8"), glow("#e6f3f5")];
    // The beams are drawn very small and stretched, which leaves them soft at the edges.
    const small = document.createElement("canvas");
    [small.width, small.height] = [72, 40];
    const beams = small.getContext("2d")!;

    let [wide, tall, frame, last, lastTop, seen] = [0, 0, 0, 0, NaN, false];
    let [lean, turn, lamp] = [0, 0, 0];
    let points: { y: number; depth: number; node?: HTMLElement }[] = [];
    let snow: { x: number; y: number; near: number; sway: number }[] = [];
    let sparks: { x: number; y: number; vx: number; vy: number; born: number; long: number }[] = [];
    const hand = { x: 0, y: 0, here: false };

    const measure = () => {
      const top = host.getBoundingClientRect().top;
      const middle = (node: HTMLElement) => {
        const box = node.getBoundingClientRect();
        return box.top + box.height / 2 - top;
      };
      points = [{ y: pool.getBoundingClientRect().top - top, depth: 0 }, ...[...pool.querySelectorAll<HTMLElement>("[data-depth]")].map((node) => ({ y: middle(node), depth: Number(node.dataset.depth), node }))];
      if (wide === canvas.clientWidth && tall === canvas.clientHeight) return;
      [wide, tall] = [canvas.clientWidth, canvas.clientHeight];
      [canvas.width, canvas.height] = [wide, tall];
      snow = Array.from({ length: Math.min(190, Math.max(70, (wide * tall) / 6500)) }, (_, i) => ({ x: Math.random() * wide, y: Math.random() * tall, near: 0.25 + Math.random() * 0.75, sway: i }));
    };

    /** How deep a line across the page is. Every stop holds still for a moment, so its number can be read. */
    const deep = (y: number) => {
      const next = points.findIndex((point) => y < point.y);
      if (next < 1) return next ? points[points.length - 1].depth : 0;
      const [a, b] = [points[next - 1], points[next]];
      const rest = tall * 0.09;
      const t = between(y, a.y + (next > 1 ? rest : 0), b.y - rest);
      return a.depth + (b.depth - a.depth) * t ** 1.6;
    };

    const draw = (time: number) => {
      frame = 0;
      const { zones, chips, per, locale } = now();
      const step = Math.min(50, time - last || 16);
      last = time;
      const top = -host.getBoundingClientRect().top;
      const moved = Number.isNaN(lastTop) ? 0 : top - lastTop;
      lastTop = top;
      const depth = deep(top + tall / 2);
      const dark = between(depth, 60, 420);
      const quiet = calm.matches;

      // The water, sampled down the screen: above you it is always a little lighter.
      host.style.setProperty("--water", `linear-gradient(${[0, 0.25, 0.5, 0.75, 1].map((k) => sea(deep(top + tall * k))).join(", ")})`);
      // Behind it all, for the moment a fast scroll is ahead of the picture.
      pool.style.backgroundColor = sea(depth);
      gauge.style.opacity = between(gauge.getBoundingClientRect().top - pool.getBoundingClientRect().top, 0, 48).toFixed(3);
      count.textContent = Math.round(depth * per).toLocaleString(locale);
      zone.textContent = zones.findLast((one) => depth >= one.from)?.name ?? "";
      for (const { y, node } of points) {
        if (!node) continue;
        const away = (y - top) / tall - 0.5;
        (node.firstElementChild as HTMLElement).style.opacity = String(Math.min(between(away, -0.36, -0.2), between(away, 0.62, 0.4)));
      }

      // The card hangs on a line, and the water pulls at both.
      if (quiet) lean = turn = 0;
      else {
        turn += (-lean * 0.011 - turn * 0.06 + Math.max(-60, Math.min(60, moved)) * 0.0035 + Math.sin(time / 900) * 0.0045) * (step / 16);
        lean += turn * (step / 16);
      }
      rope.style.rotate = `${lean.toFixed(3)}deg`;
      const [box, frameBox] = [card.getBoundingClientRect(), canvas.getBoundingClientRect()];
      const [cardX, cardY] = [box.left + box.width / 2 - frameBox.left, box.top + box.height / 2 - frameBox.top];
      const goal = now().lit ? 1 : hand.here ? between(Math.hypot(hand.x - cardX, hand.y - cardY), 260, 70) : 0;
      lamp += quiet ? goal - lamp : (goal - lamp) * Math.min(1, step * 0.008);
      // It gets wet before the middle of the screen does, or after.
      const under = box.top + box.height / 2 - pool.getBoundingClientRect().top;
      const sunk = deep(top + box.top + box.height / 2) * (1 - between(under, 0, tall * 0.7)) + depth * between(under, 0, tall * 0.7);
      const light = left(under > 0 ? sunk : 0).map((one, i) => one + [0, 0.006, 0.014][i] * dark + lamp * [1, 0.94, 0.8][i] * dark);
      card.style.backgroundColor = ink(light.map((one) => one * 0.9));
      paints.forEach((node, i) => (node.style.backgroundColor = ink(chips[i].map((one, k) => one * light[k]))));

      pen.clearRect(0, 0, wide, tall);
      pen.globalCompositeOperation = "lighter";
      const t = quiet ? 4000 : time;
      // The sun, as long as there is one.
      const sun = Math.exp(-depth / 26);
      if (sun > 0.02) {
        beams.clearRect(0, 0, 72, 40);
        for (let i = 0; i < 9; i++) {
          const x = i * 9 - 1 + Math.sin(t / 2600 + i * 2) * 2.2;
          const [thin, thick] = [1.6 + (i % 3), 5 + 3 * Math.sin(t / 1900 + i * 1.7)];
          const beam = beams.createLinearGradient(0, 0, 0, 40);
          [[0, 0], [0.12, 0.2 + 0.1 * Math.sin(t / 1300 + i * 3)], [0.95, 0]].forEach(([at, alpha]) => beam.addColorStop(at, `rgb(180 240 248 / ${alpha * sun})`));
          beams.fillStyle = beam;
          beams.beginPath();
          beams.moveTo(x, 0);
          beams.lineTo(x + thin, 0);
          beams.lineTo(x - 6 + thick, 40);
          beams.lineTo(x - 7 - thick, 40);
          beams.fill();
        }
        pen.drawImage(small, 0, 0, wide, tall);
      }
      // The lamp in your hand, or the one on the card.
      const [lampX, lampY] = now().lit ? [cardX, cardY] : [hand.x, hand.y];
      const beam = now().lit || hand.here ? dark : 0;
      const reach = Math.min(300, wide * 0.42);
      if (beam) {
        pen.globalAlpha = 0.3 * beam;
        pen.drawImage(warm, lampX - reach, lampY - reach, reach * 2, reach * 2);
      }
      // Marine snow. It falls slower than you do.
      for (const flake of snow) {
        if (!quiet) flake.y += step * 0.006 * flake.near;
        flake.y = (((flake.y - moved * flake.near * 0.7) % tall) + tall) % tall;
        const x = flake.x + (quiet ? 0 : Math.sin(t / 2400 + flake.sway) * 9);
        const lighted = beam * between(Math.hypot(x - lampX, flake.y - lampY), reach * 0.9, 0);
        pen.globalAlpha = flake.near * (0.2 + 0.7 * lighted);
        const size = 2.5 + flake.near * 5;
        pen.drawImage(dust, x - size, flake.y - size, size * 2, size * 2);
      }
      // A string of animals that live as one, and light up in turn.
      const there = Math.min(between(depth, 500, 1100), between(depth, 7500, 5200));
      if (there) {
        const [gap, many] = [Math.min(11, wide / 60), 58];
        const headX = wide * 1.15 - ((t * 0.02 + wide * 0.62) % (wide * 1.3 + gap * many));
        for (let i = 0; i < many; i++) {
          const along = i / many;
          const x = headX + i * gap;
          const y = tall * (0.8 + 0.05 * Math.sin(t / 5200)) + Math.sin(i * 0.17 - t / 1100) * (5 + 26 * along) + Math.sin(i * 0.06 + t / 2300) * 18;
          const near = hand.here ? between(Math.hypot(x - hand.x, y - hand.y), 190, 40) : 0;
          const wave = Math.max(0, Math.sin(i * 0.2 + t / 420)) ** 8;
          pen.globalAlpha = there * Math.min(1, 0.16 + wave * 0.75 + near) * (1 - along * 0.45);
          const size = (i ? 9 : 17) - along * 4 + wave * 5;
          pen.drawImage(i % 9 === 4 ? warm : spark, x - size, y - size, size * 2, size * 2);
        }
      }
      // Whatever you stir up answers with light.
      if (!quiet && dark > 0.6 && Math.abs(moved) > 5) {
        for (let i = 0; i < 2; i++) sparks.push({ x: Math.random() * wide, y: Math.random() * tall, vx: 0, vy: 0, born: time, long: 500 + Math.random() * 900 });
      }
      sparks = sparks.filter((one) => time - one.born < one.long);
      for (const one of sparks) {
        const age = (time - one.born) / one.long;
        one.x += one.vx * step;
        one.y += one.vy * step - moved * 0.5;
        one.vx *= 0.96;
        one.vy *= 0.96;
        const size = 5 + 7 * Math.sin(Math.PI * Math.min(1, age * 2.2));
        pen.globalAlpha = Math.sin(Math.PI * Math.min(1, age * 1.02) ** 0.5) * dark;
        pen.drawImage(spark, one.x - size, one.y - size, size * 2, size * 2);
      }
      pen.globalAlpha = 1;
      if (!quiet) ask();
    };
    const ask = () => {
      if (seen) frame ||= requestAnimationFrame(draw);
    };
    const move = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      const fast = hand.here ? Math.hypot(x - hand.x, y - hand.y) : 0;
      const dark = between(deep(-host.getBoundingClientRect().top + tall / 2), 60, 420);
      if (!calm.matches && dark > 0.3) {
        for (let i = 0; i < Math.min(5, fast / 14); i++) {
          const way = Math.random() * 6.28;
          const far = Math.random() * 26;
          sparks.push({ x: x + Math.cos(way) * far, y: y + Math.sin(way) * far, vx: (x - hand.x) * 0.0015 + Math.cos(way) * 0.02, vy: (y - hand.y) * 0.0015 + Math.sin(way) * 0.02, born: performance.now() + Math.random() * 90, long: 600 + Math.random() * 1100 });
        }
      }
      Object.assign(hand, { x, y, here: event.pointerType === "mouse" });
      ask();
    };
    const leave = () => {
      hand.here = false;
      ask();
    };

    again.current = () => {
      measure();
      ask();
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      last = 0;
      ask();
    });
    watch.observe(host);
    const sizes = new ResizeObserver(again.current);
    sizes.observe(host);
    sizes.observe(canvas);
    window.addEventListener("scroll", ask, { passive: true, capture: true });
    calm.addEventListener("change", ask);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      sizes.disconnect();
      window.removeEventListener("scroll", ask, { capture: true });
      calm.removeEventListener("change", ask);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);
  // Other stops, another unit, the lamp: whatever changed, it is looked at anew.
  React.useEffect(() => again.current?.());

  return (
    <section ref={root} className={cn("@container relative isolate bg-background", className)} {...props}>
      <style href="deep-end" precedence="default">
        {`@keyframes deep-end-swell { to { transform: translateX(-50%); } }`}
      </style>
      {/* The line and the number stay with you all the way down. */}
      <div className="pointer-events-none sticky top-0 z-20 -mb-[100svh] h-svh overflow-clip">
        <div ref={line} className="absolute top-0 right-6 flex origin-top flex-col items-center @3xl:right-auto @3xl:left-[8cqw]">
          <span aria-hidden className="h-[9svh] w-0.5 bg-[#a99570] @3xl:h-[15svh]" />
          <button
            type="button"
            data-card
            aria-label={lampLabel}
            aria-pressed={lit}
            onClick={() => setLit((on) => !on)}
            className="pointer-events-auto relative -mt-2 grid w-20 cursor-pointer grid-cols-2 gap-1 rounded-xl bg-white p-1.5 pt-6 shadow-[0_10px_24px_-10px_rgb(0_0_0/0.45)] outline-none focus-visible:ring-3 focus-visible:ring-[#9adcf0] @3xl:w-34 @3xl:gap-1.5 @3xl:rounded-[1.125rem] @3xl:p-2.5 @3xl:pt-8"
          >
            <span aria-hidden className="absolute top-1.5 left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-[#a99570] shadow-[inset_0_0_0_3px_#8a7a5c] @3xl:top-2.5 @3xl:size-3" />
            {chips.map((chip, i) => (
              <span key={i} data-chip className="aspect-[6/5] rounded-md @3xl:rounded-lg" style={{ backgroundColor: chip }} />
            ))}
          </button>
        </div>
        <div data-gauge className="absolute top-[13svh] left-6 text-white opacity-0 @3xl:top-[52svh] @3xl:left-[8cqw]">
          <p data-zone className="font-medium @3xl:text-lg" />
          <p data-count aria-hidden className="-ml-[0.04em] text-[clamp(3.5rem,11cqw,9rem)] leading-[0.95] font-semibold tracking-[-0.05em]">
            0
          </p>
          <p aria-hidden className="mt-1 text-white/90 @3xl:mt-2 @3xl:text-lg">
            {caption}
          </p>
        </div>
      </div>

      <div className="relative z-10 grid min-h-[78svh] content-end px-6 pt-[34svh] pb-20 @3xl:min-h-[66svh] @3xl:content-center @3xl:py-16 @3xl:pr-[8cqw] @3xl:pl-[46cqw]">{children}</div>

      <div ref={water} className="relative text-white">
        <div aria-hidden className="absolute inset-x-0 bottom-full -mb-px h-6 overflow-clip">
          <svg viewBox="0 0 2400 24" preserveAspectRatio="none" className="h-full w-[max(200%,120rem)] motion-safe:animate-[deep-end-swell_16s_linear_infinite]">
            <path d={`M0 14${"q75-18 150 0t150 0".repeat(8)}V24H0Z`} fill={sea(0)} />
          </svg>
        </div>
        <div aria-hidden className="sticky top-0 -mb-[100svh] h-svh overflow-clip" style={{ background: `var(--water, linear-gradient(${sea(0)}, ${sea(30)}))` }}>
          <canvas ref={sheet} className="size-full" />
        </div>
        <ol className="relative z-10">
          {stops.map((stop, i) => (
            <li key={i} data-depth={stop.depth} className="flex items-center px-6 pt-[22svh] @3xl:py-10 @3xl:pr-[8cqw] @3xl:pl-[46cqw]" style={{ minHeight: `${i === stops.length - 1 ? 100 : pace * 100}svh` }}>
              <div>
                <p className="sr-only">
                  {Math.round(stop.depth * (unit === "feet" ? 3.28084 : 1)).toLocaleString(locale)} {caption}
                </p>
                <h3 className="text-[clamp(1.875rem,4.4cqw,3.5rem)] leading-[1.02] font-semibold tracking-[-0.03em] text-balance">{stop.title}</h3>
                {stop.text && <div className="mt-4 max-w-[36ch] text-lg leading-7 text-pretty text-white/90">{stop.text}</div>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
