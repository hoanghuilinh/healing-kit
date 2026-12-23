"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ByCandlelightProps extends React.ComponentProps<"section"> {
  /** The words on the wall. */
  text?: string;
  as?: "h1" | "h2" | "h3" | "p";
  /** The wall when nothing shines on it, as a hex color. */
  wall?: string;
  /** How far the letters stand off the wall. More makes longer shadows. */
  lift?: number;
  /** Where the candle stands while nobody holds it, as a share of the width and the height. Leave it out, and it stands lower on a phone. */
  home?: [x: number, y: number];
  lit?: boolean;
  defaultLit?: boolean;
  onLitChange?: (lit: boolean) => void;
  outLabel?: string;
  litLabel?: string;
}

const hex = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], much: number) => `rgb(${a.map((one, i) => Math.round(one + (b[i] - one) * much)).join(" ")})`;
const [CREAM, MOON] = ["#fff0d2", "#c3cfe4"].map(hex);
/** From the letter to the end of its shadow, in steps small enough to run together. */
const STEPS = [0.16, 0.34, 0.54, 0.76, 1];
/** Old plaster, uneven enough to catch the light. */
const PLASTER = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='640' height='640'><filter id='p' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='.011 .017' numOctaves='7' seed='4' stitchTiles='stitch'/><feDiffuseLighting surfaceScale='7' lighting-color='#fff'><feDistantLight azimuth='240' elevation='50'/></feDiffuseLighting></filter><rect width='640' height='640' filter='url(#p)'/></svg>")}")`;

/** Words on a wall and a candle in your hand. Every letter throws its own shadow, away from the flame. */
export function ByCandlelight({
  text = "After nine, only candles",
  as: Tag = "h2",
  wall = "#2a1f18",
  lift = 1,
  home,
  lit: litProp,
  defaultLit = true,
  onLitChange,
  outLabel = "Blow out the candle",
  litLabel = "Light the candle",
  className,
  style,
  children,
  onClick,
  ref,
  ...props
}: ByCandlelightProps) {
  const root = React.useRef<HTMLElement>(null);
  const candle = React.useRef<HTMLButtonElement>(null);
  const [litState, setLitState] = React.useState(defaultLit);
  const [puffs, setPuffs] = React.useState(0);
  const lit = litProp ?? litState;
  React.useImperativeHandle(ref, () => root.current!);
  const again = React.useRef<() => void>(undefined);
  const now = React.useEffectEvent(() => ({ lit, lift, wall: hex(wall) }));

  const toggle = () => {
    setLitState(!lit);
    if (lit) setPuffs((many) => many + 1);
    onLitChange?.(!lit);
  };

  React.useEffect(() => {
    const [host, stick] = [root.current!, candle.current!];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let [wide, tall, frame, last, seen] = [0, 0, 0, 0, false];
    let [x, y, restX, restY, glow, speed] = [NaN, 0, 0, 0, 0, 0];
    let goal: [number, number] | null = null;
    let letters: { front: HTMLElement; back: HTMLElement; x: number; y: number }[] = [];

    const measure = () => {
      const box = host.getBoundingClientRect();
      [wide, tall] = [box.width, box.height];
      // Where the styles have put it, without where it has been carried since.
      [restX, restY] = [stick.offsetLeft + 44, stick.offsetTop + 32];
      if (Number.isNaN(x)) [x, y] = [restX, restY];
      const [front, back] = ["front", "back"].map((name) => [...host.querySelectorAll<HTMLElement>(`[data-${name}] [data-letter]`)]);
      letters = front.map((node, i) => {
        const own = node.getBoundingClientRect();
        return { front: node, back: back[i], x: own.left + own.width / 2 - box.left, y: own.top + own.height / 2 - box.top };
      });
    };

    const draw = (time: number) => {
      frame = 0;
      const { lit, lift, wall } = now();
      const quiet = calm.matches;
      // Standing still, thirty pictures a second are plenty for a flicker.
      if (!goal && time - last < 30) return ask();
      const step = Math.min(50, time - last || 16);
      last = time;
      const at = goal ?? [restX, restY];
      const to = [Math.min(wide - 34, Math.max(34, at[0])), Math.min(tall - 150, Math.max(46, at[1]))];
      const ease = quiet ? 1 : 1 - Math.exp(-step / (goal ? 85 : 420));
      const before = x;
      x += (to[0] - x) * ease;
      y += (to[1] - y) * ease;
      speed += ((x - before) / step - speed) * 0.2;
      glow += ((lit ? 1 : 0) - glow) * (quiet ? 1 : 1 - Math.exp(-step / 110));

      // A flame is never still, so neither is any shadow.
      const [shakeX, shakeY] = quiet ? [0, 0] : [Math.sin(time / 173) * 1.6 + Math.sin(time / 61) * 0.9, Math.sin(time / 127) * 2.1 + Math.sin(time / 47) * 0.8];
      const flicker = quiet ? 1 : 1 + 0.035 * Math.sin(time / 97) + 0.03 * Math.sin(time / 231);
      const [fx, fy] = [x + shakeX - speed * 14, y + shakeY];
      stick.style.transform = `translate(${(x - restX).toFixed(1)}px, ${(y - restY).toFixed(1)}px)`;
      stick.style.setProperty("--lean", `${(Math.max(-46, Math.min(46, -speed * 34)) + shakeX * 1.1).toFixed(1)}deg`);
      stick.style.setProperty("--tall", (flicker + Math.abs(speed) * 0.05).toFixed(3));
      host.style.setProperty("--x", `${fx.toFixed(1)}px`);
      host.style.setProperty("--y", `${fy.toFixed(1)}px`);
      host.style.setProperty("--glow", (glow * flicker * 0.95).toFixed(3));

      const reach = Math.max(420, Math.min(wide, 1300) * 0.5);
      const from = wall.map((one, i) => one + (MOON[i] - one) * 0.78);
      for (const letter of letters) {
        const [dx, dy] = [letter.x - fx, letter.y - fy];
        const far = Math.hypot(dx, dy) || 1;
        const near = Math.exp(-((far / reach) ** 2)) * glow;
        const long = Math.min(far * 0.13, 74) * lift;
        const [sx, sy] = [(dx / far) * long, (dy / far) * long];
        const dark = glow * (0.2 + 0.36 * near);
        const base = from.map((one, i) => one + (wall[i] * 0.3 + CREAM[i] * 0.7 - one) * glow);
        letter.front.style.color = mix(base, CREAM, near);
        letter.back.style.textShadow = [
          // The edge that faces the flame catches it, and the other one shows how thick the letter is.
          `${((-dx / far) * 1.1).toFixed(2)}px ${((-dy / far) * 1.1).toFixed(2)}px 0 rgb(255 250 236 / ${(near * 0.9).toFixed(2)})`,
          `${((dx / far) * 1.3).toFixed(2)}px ${((dy / far) * 1.3).toFixed(2)}px 0 rgb(92 56 28 / ${(near * 0.85).toFixed(2)})`,
          ...STEPS.map((k) => `${(sx * k).toFixed(1)}px ${(sy * k).toFixed(1)}px ${(1 + long * 0.2 * k).toFixed(1)}px rgb(8 4 2 / ${(dark * (1.1 - k * 0.6)).toFixed(3)})`),
        ].join();
      }
      const moving = Math.hypot(to[0] - x, to[1] - y) > 0.3 || Math.abs((lit ? 1 : 0) - glow) > 0.004;
      if (!quiet && (lit || moving)) ask();
    };
    const ask = () => {
      if (seen) frame ||= requestAnimationFrame(draw);
    };
    const point = (event: PointerEvent) => {
      const held = stick.hasPointerCapture(event.pointerId);
      if (event.pointerType !== "mouse" && !held) return;
      const box = host.getBoundingClientRect();
      // You hold it by the stick, and the flame is above your hand.
      goal = [event.clientX - box.left, event.clientY - box.top - 58];
      ask();
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      goal = null;
      ask();
    };
    const key = (event: KeyboardEvent) => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!way) return;
      event.preventDefault();
      goal = [Math.min(wide, Math.max(0, (goal?.[0] ?? x) + way[0] * 48)), Math.min(tall, Math.max(0, (goal?.[1] ?? y) + way[1] * 48))];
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
    document.fonts.ready.then(again.current);
    calm.addEventListener("change", ask);
    host.addEventListener("pointermove", point);
    host.addEventListener("pointerleave", leave);
    stick.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      sizes.disconnect();
      calm.removeEventListener("change", ask);
      host.removeEventListener("pointermove", point);
      host.removeEventListener("pointerleave", leave);
      stick.removeEventListener("keydown", key);
    };
  }, []);
  React.useEffect(() => again.current?.());

  const words = text.split(/\s+/).map((word, w) => (
    <React.Fragment key={w}>
      <span className="inline-block whitespace-nowrap">
        {[...word].map((letter, i) => (
          <span key={i} data-letter className="inline-block">
            {letter}
          </span>
        ))}
      </span>{" "}
    </React.Fragment>
  ));

  return (
    <section
      ref={root}
      data-lit={lit}
      onClick={(event) => {
        onClick?.(event);
        // With a mouse the candle is your pointer, so a click anywhere on the wall is a click on it.
        if (!event.defaultPrevented && !(event.target as Element).closest("a, button, input, select, textarea, label, summary") && getSelection()?.isCollapsed !== false && matchMedia("(pointer: fine)").matches) toggle();
      }}
      className={cn("group/candle @container relative isolate overflow-clip text-[#fff0d2]", className)}
      style={{ backgroundColor: wall, ...style }}
      {...props}
    >
      <style href="by-candlelight" precedence="default">
        {`@keyframes candle-smoke { from { opacity: 0.55; transform: translate(-50%, 0) scale(0.5, 0.7); } 45% { transform: translate(calc(-50% + var(--way) * 7px), -52px) scale(1.1, 1.1); } to { opacity: 0; transform: translate(calc(-50% + var(--way) * -12px), -128px) scale(2.4, 1.5); } }
@keyframes candle-ember { from { background-color: #ff8a3c; box-shadow: 0 0 7px 2px #ff7a2c; } to { background-color: #1b120c; box-shadow: none; } }`}
      </style>
      {/* The room without the candle: a little moon from the window. */}
      <span aria-hidden className="absolute inset-0 -z-10" style={{ background: `radial-gradient(110% 100% at 88% -12%, rgb(${MOON.join(" ")} / 0.24), transparent 66%), color-mix(in oklab, ${wall}, #070a12 58%)`, opacity: "calc(1 - var(--glow, 1))" }} />
      <span
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          opacity: "var(--glow, 1)",
          background: `radial-gradient(circle at var(--x, ${(home?.[0] ?? 0.78) * 100}%) var(--y, ${(home?.[1] ?? 0.5) * 100}%), color-mix(in oklab, ${wall}, #ffbf73 46%), color-mix(in oklab, ${wall}, #f0964a 33%) max(9rem, 12cqw), color-mix(in oklab, ${wall}, #d8762f 16%) max(18rem, 27cqw), color-mix(in oklab, ${wall}, #000 12%) max(32rem, 52cqw), color-mix(in oklab, ${wall}, #000 46%) max(56rem, 96cqw))`,
        }}
      />
      <span aria-hidden className="absolute inset-0 -z-10 opacity-45 mix-blend-overlay" style={{ backgroundImage: PLASTER }} />
      <Tag className="relative m-0 font-[inherit]">
        <span className="sr-only">{text}</span>
        <span aria-hidden data-back className="absolute inset-0 text-transparent select-none">
          {words}
        </span>
        <span aria-hidden data-front className="relative">
          {words}
        </span>
      </Tag>
      {children}

      <button
        ref={candle}
        type="button"
        aria-label={lit ? outLabel : litLabel}
        onClick={toggle}
        onPointerDown={(event) => event.pointerType !== "mouse" && event.currentTarget.setPointerCapture(event.pointerId)}
        style={home && { left: `${home[0] * 100}%`, top: `${home[1] * 100}%` }}
        className="pointer-events-none absolute top-[77%] left-4/5 z-10 -mt-8 -ml-11 h-44 w-22 touch-none rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-[#ffd9a0] pointer-coarse:pointer-events-auto @2xl:top-1/2 @2xl:left-[78%]"
      >
        {/* Everything hangs from the middle of the flame. */}
        <span aria-hidden className="absolute top-8 left-11">
          <span
            className="absolute -top-6 -left-2 h-10 w-4 origin-[50%_88%] opacity-0 group-data-[lit=true]/candle:opacity-100 motion-safe:scale-0 motion-safe:transition-[scale,opacity] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.3,1.7,0.5,1)] motion-safe:group-data-[lit=true]/candle:scale-100"
          >
            <span className="absolute inset-0 origin-[50%_88%] [transform:rotate(var(--lean,0deg))_scaleY(var(--tall,1))]">
              <span className="absolute -inset-x-4 -inset-y-3 rounded-full bg-[#ff9d3f]/45 blur-md" />
              <span className="absolute inset-0 rounded-[50%_50%_50%_50%/72%_72%_28%_28%] bg-[radial-gradient(60%_44%_at_50%_74%,#fffbe9_30%,#ffe08a_62%,#ff9a34_100%)] shadow-[0_0_12px_2px_rgb(255_170_80/0.8)]" />
              <span className="absolute bottom-0 left-1/2 h-3 w-2 -translate-x-1/2 rounded-full bg-[#4b83ff]/55 blur-[2px]" />
            </span>
          </span>
          <span key={`wick${puffs}`} className={cn("absolute top-2.5 -left-px h-2.5 w-0.5 rounded-full bg-[#1b120c]", puffs > 0 && !lit && "motion-safe:animate-[candle-ember_1.8s_ease-out]")} />
          {puffs > 0 && !lit && (
            <span key={`smoke${puffs}`} className="absolute top-1 left-0 motion-reduce:hidden">
              {[-1, 1, -0.4].map((way, i) => (
                <span key={i} className="absolute bottom-0 left-0 h-14 w-2.5 origin-bottom rounded-full bg-[#dfe4ee]/60 opacity-0 blur-[5px] motion-safe:animate-[candle-smoke_2.4s_ease-out]" style={{ "--way": way, animationDelay: `${i * 0.28}s` } as React.CSSProperties} />
              ))}
            </span>
          )}
          {/* Wax, lit through from the top, on a small brass plate. */}
          <span className="absolute inset-0 [filter:brightness(calc(0.4+0.6*var(--glow,1)))]">
            <span className="absolute top-4.5 -left-3 h-24 w-6 rounded-t-md rounded-b-sm bg-[linear-gradient(90deg,#cdb894,#f7ead0_38%,#efdfc0_62%,#b59f7b)] before:absolute before:inset-0 before:rounded-[inherit] before:bg-[linear-gradient(#ffd38a,#ffb85f_18%,transparent_64%)] before:opacity-(--glow,1)">
              <span className="absolute inset-x-0 -top-0.5 h-1.5 rounded-[50%] bg-[#fff3d8]" />
              <span className="absolute top-1 -left-0.5 h-9 w-1.5 rounded-full bg-[#f3e4c6]" />
            </span>
            <span className="absolute top-[6.6rem] -left-5 h-3.5 w-10 rounded-sm bg-[linear-gradient(90deg,#6d4c1c,#d9ac57_40%,#8a6428)]" />
            <span className="absolute top-[7.2rem] left-7 size-6 rounded-full border-4 border-[#a87a34]" />
            <span className="absolute top-[7.25rem] -left-10 h-4 w-20 rounded-[0.4rem_0.4rem_1.6rem_1.6rem/0.4rem_0.4rem_0.9rem_0.9rem] bg-[linear-gradient(90deg,#5d3f16,#e0b563_36%,#9b7130_70%,#5a3d15)] shadow-[0_8px_14px_-6px_rgb(0_0_0/0.6)]" />
          </span>
        </span>
      </button>
    </section>
  );
}
