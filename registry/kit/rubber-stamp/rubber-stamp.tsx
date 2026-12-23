"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface StampMark {
  /** Middle of the mark, in percent of the page. */
  x: number;
  y: number;
  /** How crooked it is, in degrees. */
  turn: number;
  /** Decides where the ink is thin. The same number always looks the same, so it can be saved. */
  seed: number;
}

export interface RubberStampProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  /** What the stamp says. */
  label?: string;
  /** A small line under it, such as a name or a date. */
  note?: string;
  /** Name of the button, for screen readers. */
  action?: string;
  /** The page to stamp. */
  children: React.ReactNode;
  value?: StampMark | null;
  defaultValue?: StampMark | null;
  onValueChange?: (value: StampMark | null) => void;
  /** Where it lands when it is pressed instead of dragged, in percent of the page. */
  spot?: [number, number];
  /** Color of the ink. */
  ink?: string;
  /** How dry the ink pad is, from 0 to 1. */
  dry?: number;
  /** Next to the ink pad, before the page is stamped. */
  hint?: string;
  undo?: string;
  /** A soft thump. Browsers allow it because it follows a press. */
  sound?: boolean;
}

/** Where the stamp is: away from its pad in pixels, how crooked, and how far above the paper, from 0 to 1. */
interface Pose {
  x: number;
  y: number;
  turn: number;
  lift: number;
}
const HOME: Pose = { x: 0, y: 0, turn: 0, lift: 0 };
const place = ({ x, y, turn, lift }: Pose) => `translate(${x}px, ${y - lift * 14}px) rotate(${turn}deg) scale(${1 + lift * 0.1})`;
const shade = ({ lift }: Pose) => ({ transform: `translateY(${3 + lift * 30}px) scale(${1 - lift * 0.05})`, opacity: `${0.85 - lift * 0.4}`, filter: `blur(${3 + lift * 13}px)` });
const grain = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="420" height="160"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.007 0.34" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.16  0 0 0 0 0.05  0 1.7 0 0 -0.62"/></filter><rect width="420" height="160" filter="url(#g)"/></svg>')}")`;

/** The rubber: what it says, in a double line. */
function Rubber({ label, note, className, ...props }: { label: string; note?: string } & React.ComponentProps<"span">) {
  return (
    <span className={cn("block rounded-[10px] border-[3px] border-current p-[3px] text-center whitespace-nowrap uppercase", className)} {...props}>
      <span className="block rounded-[4px] border border-current px-4 pt-2 pb-1.5">
        <span className="block text-[1.75rem] leading-none font-extrabold tracking-[0.06em]">{label}</span>
        {note && <span className="mt-1.5 block text-[0.6875rem] leading-none font-bold tracking-[0.14em]">{note}</span>}
      </span>
    </span>
  );
}

/** The ink on the paper, without the stamp that made it. For a page that only shows what was stamped. */
export function StampInk({ label, note, ink = "#c8321f", seed = 7, dry = 0.3, className, style, ...props }: { label: string } & Pick<RubberStampProps, "note" | "ink" | "dry"> & Partial<Pick<StampMark, "seed">> & React.ComponentProps<"div">) {
  const id = React.useId();
  return (
    <div role="img" aria-label={[label, note].filter(Boolean).join(", ")} className={cn("w-fit text-(--ink) dark:text-[color-mix(in_oklab,var(--ink),#fff_35%)]", className)} style={{ ...style, "--ink": ink } as React.CSSProperties} {...props}>
      {/* Wet ink is darker. It dries in a second or two. */}
      <style href="rubber-stamp" precedence="default">{`@keyframes rubber-stamp-dry{from{filter:brightness(0.72) saturate(1.3)}}`}</style>
      <div className="motion-safe:animate-[rubber-stamp-dry_1.6s_ease-out]">
        <Rubber label={label} note={note} style={{ filter: `url(#${id})`, maskImage: `linear-gradient(${seed % 360}deg, rgb(0 0 0 / ${1 - dry * 0.75}), #000 65%)` }} />
      </div>
      <svg aria-hidden className="absolute size-0">
        <filter id={id} x="-6%" y="-12%" width="112%" height="124%" colorInterpolationFilters="sRGB">
          {/* Rubber is never quite straight along the edge. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves={2} seed={seed} result="fine" />
          <feDisplacementMap in="SourceGraphic" in2="fine" scale={2.2} xChannelSelector="R" yChannelSelector="G" result="cut" />
          {/* The ink is pushed outward, so the middle of a line is lighter than its rim. */}
          <feMorphology in="cut" operator="erode" radius={0.9} result="core" />
          <feGaussianBlur in="core" stdDeviation={0.7} result="core" />
          <feComposite in="cut" in2="core" operator="arithmetic" k2={1} k3={-0.24} result="print" />
          {/* Here and there the pad was dry, and paper is rough. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.028 0.045" numOctaves={3} seed={seed + 1} result="patches" />
          <feColorMatrix in="patches" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 ${0.22 - dry * 1.05}`} result="patches" />
          <feColorMatrix in="fine" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 6 0 ${-0.7 - dry * 2.2}`} result="grain" />
          <feComposite in="print" in2="patches" operator="in" result="print" />
          <feComposite in="print" in2="grain" operator="in" />
        </filter>
      </svg>
    </div>
  );
}

/** A short, dull knock: a falling tone with a bit of noise on top. */
function thump() {
  const audio = new AudioContext();
  const now = audio.currentTime;
  const [tone, level] = [audio.createOscillator(), audio.createGain()];
  tone.frequency.setValueAtTime(170, now);
  tone.frequency.exponentialRampToValueAtTime(52, now + 0.09);
  level.gain.setValueAtTime(0.5, now);
  level.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  const noise = audio.createBufferSource();
  noise.buffer = audio.createBuffer(1, 1200, audio.sampleRate);
  noise.buffer.getChannelData(0).forEach((_, i, data) => (data[i] = (Math.random() * 2 - 1) * 0.22 * (1 - i / 1200) ** 3));
  tone.connect(level).connect(audio.destination);
  noise.connect(audio.destination);
  tone.start();
  noise.start();
  tone.stop(now + 0.2);
  tone.onended = () => void audio.close();
}

/** A rubber stamp next to a page. Press it and it goes there by itself, or drag it to the place you like. No two marks look the same. */
export function RubberStamp({
  ref,
  label = "Approved",
  note,
  action = label,
  children,
  value,
  defaultValue = null,
  onValueChange,
  spot = [74, 74],
  ink = "#c8321f",
  dry = 0.3,
  hint,
  undo = "Undo",
  sound = false,
  className,
  style,
  ...props
}: RubberStampProps) {
  const [own, setOwn] = React.useState(defaultValue);
  const mark = value === undefined ? own : value;
  // The last one stays around while it fades.
  const [last, setLast] = React.useState(mark);
  if (mark && mark !== last) setLast(mark);
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const page = React.useRef<HTMLDivElement>(null);
  const stamp = React.useRef<HTMLButtonElement>(null);
  const pose = React.useRef(HOME);
  const busy = React.useRef(false);
  const grip = React.useRef<{ id: number; dx: number; dy: number; x: number; y: number; moved: boolean } | null>(null);
  const change = (next: StampMark | null) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  /** Moves the stamp and its shadow together. */
  const go = async (to: Pose, duration: number, easing: string) => {
    const [body, shadow] = [stamp.current!, stamp.current!.firstElementChild as HTMLElement];
    const from = pose.current;
    pose.current = to;
    body.style.transform = place(to);
    Object.assign(shadow.style, shade(to));
    if (!duration) return;
    shadow.animate([shade(from), shade(to)], { duration, easing });
    await body.animate([{ transform: place(from) }, { transform: place(to) }], { duration, easing }).finished;
  };
  /** From the middle of the pad to a point of the page. */
  const toward = ([x, y]: [number, number]) => {
    const [paper, body] = [page.current!, stamp.current!.parentElement!];
    const [to, from] = [paper.getBoundingClientRect(), body.getBoundingClientRect()];
    return { x: to.left + (to.width * x) / 100 - from.left - from.width / 2, y: to.top + (to.height * y) / 100 - from.top - from.height / 2 };
  };
  const press = async (x: number, y: number, turn: number) => {
    const paper = page.current!;
    const origin = toward([0, 0]);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    busy.current = true;
    if (!calm) await go({ x, y, turn, lift: 0 }, 110, "cubic-bezier(0.5, 0, 1, 0.6)");
    change({ x: Math.round(((x - origin.x) / paper.offsetWidth) * 1e4) / 100, y: Math.round(((y - origin.y) / paper.offsetHeight) * 1e4) / 100, turn: Math.round(turn * 10) / 10, seed: Math.floor(Math.random() * 1e4) });
    navigator.vibrate?.(14);
    if (sound) thump();
    if (!calm) {
      paper.animate([{ transform: "none" }, { transform: "translateY(2px) scale(0.997)" }, { transform: "none" }], { duration: 200, easing: "ease-out" });
      await new Promise((done) => setTimeout(done, 150));
      await go({ x: x + 6, y: y - 10, turn: turn + 1.5, lift: 1 }, 220, "cubic-bezier(0.2, 0.7, 0.3, 1)");
      await go(HOME, 460, "cubic-bezier(0.6, 0, 0.2, 1)");
    } else await go(HOME, 0, "linear");
    busy.current = false;
  };
  const onClick = async () => {
    if (busy.current || grip.current?.moved) return;
    const { x, y } = toward(spot);
    const turn = -4 - Math.random() * 8;
    busy.current = true;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await go({ x: x * 0.12, y: y * 0.12, turn: turn * 0.2, lift: 0.7 }, 200, "cubic-bezier(0.4, 0, 0.8, 0.6)");
      await go({ x, y, turn, lift: 1 }, 380, "cubic-bezier(0.2, 0.5, 0.3, 1)");
    }
    await press(x, y, turn);
  };

  const box = "relative rounded-[18px] p-2";
  return (
    <div ref={root} className={cn("flex flex-col gap-5", className)} style={{ ...style, "--ink": ink } as React.CSSProperties} {...props}>
      <div ref={page} className="relative">
        {children}
        {/* Ink that misses the page is not on the page. */}
        <div className="pointer-events-none absolute inset-0 overflow-clip">
          {last && (
            <StampInk
              key={last.seed}
              label={label}
              note={note}
              ink={ink}
              seed={last.seed}
              dry={dry}
              aria-hidden={!mark}
              className="absolute -translate-1/2 transition-opacity duration-400"
              style={{ left: `${last.x}%`, top: `${last.y}%`, rotate: `${last.turn}deg`, opacity: mark ? 1 : 0 }}
            />
          )}
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 max-sm:flex-col-reverse">
        <div role="status" className="flex min-h-10 items-center text-sm text-muted-foreground">
          {mark ? (
            <>
              <span className="sr-only">{label}. </span>
              <button type="button" onClick={() => change(null)} className="-mx-3 h-10 rounded-lg px-3 font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
                {undo}
              </button>
            </>
          ) : (
            hint
          )}
        </div>
        {/* The ink pad, in its tin. */}
        <div className="shrink-0 rounded-[30px] bg-linear-to-b from-[#4a4c50] to-[#2b2c2f] p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(0_0_0/0.3),0_6px_14px_-4px_rgb(0_0_0/0.35)]">
          <div className="rounded-[24px] bg-[color-mix(in_oklab,var(--ink)_72%,#000)] p-1.5 shadow-[inset_0_2px_5px_rgb(0_0_0/0.55)]">
            <div className="relative z-10">
              {/* What the rubber leaves behind in the felt, the other way around. */}
              <Rubber aria-hidden label={label} note={note} className="absolute inset-2 -scale-x-100 text-black opacity-25 blur-[0.6px]" />
              <button
                ref={stamp}
                type="button"
                // People who speak to their computer say what they see on it.
                aria-label={action.toLowerCase().includes(label.toLowerCase()) ? action : `${action}: ${label}`}
                onClick={onClick}
                onPointerDown={(event) => {
                  if (busy.current || event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  grip.current = { id: event.pointerId, dx: event.clientX, dy: event.clientY, x: event.clientX, y: event.clientY, moved: false };
                }}
                onPointerMove={(event) => {
                  const held = grip.current;
                  if (!held || held.id !== event.pointerId || busy.current) return;
                  if (!held.moved && Math.hypot(event.clientX - held.dx, event.clientY - held.dy) < 6) return;
                  // It may hang over the edge a little, and no further.
                  const [whole, pad] = [root.current!.getBoundingClientRect(), event.currentTarget.parentElement!.getBoundingClientRect()];
                  const x = Math.max(whole.left - pad.left - 14, Math.min(whole.right - pad.right + 14, event.clientX - held.dx));
                  const y = Math.max(whole.top - pad.top - 14, Math.min(whole.bottom - pad.bottom + 14, event.clientY - held.dy));
                  const speed = event.clientX - held.x;
                  held.x = event.clientX;
                  if (!held.moved) {
                    held.moved = true;
                    void go({ x, y, turn: -6, lift: 1 }, 140, "ease-out").catch(() => {});
                  } else void go({ x, y, turn: Math.max(-16, Math.min(10, pose.current.turn * 0.94 - 0.36 + speed * 0.18)), lift: 1 }, 0, "linear");
                }}
                onPointerUp={(event) => {
                  const held = grip.current;
                  if (!held?.moved || held.id !== event.pointerId) return;
                  const { x, y, turn } = pose.current;
                  const paper = page.current!;
                  const origin = toward([0, 0]);
                  const over = x > origin.x && y > origin.y && x < origin.x + paper.offsetWidth && y < origin.y + paper.offsetHeight;
                  if (over) void press(x, y, turn);
                  else void go(HOME, 380, "cubic-bezier(0.3, 0, 0.2, 1)");
                  // The click that follows belongs to the drag.
                  setTimeout(() => (grip.current = null));
                }}
                onPointerCancel={() => {
                  if (grip.current?.moved) void go(HOME, 300, "ease-out");
                  grip.current = null;
                }}
                className={cn(box, "group block cursor-grab touch-none outline-none select-none active:cursor-grabbing")}
              >
                <span className="absolute inset-0 rounded-[18px] bg-black" style={shade(HOME)} />
                <span className="absolute inset-0 rounded-[18px] bg-(--ink) brightness-60" />
                <span
                  className="absolute inset-x-0 -top-0.5 bottom-0.5 rounded-[18px] shadow-[inset_0_1px_0_rgb(255_255_255/0.55),inset_0_-3px_6px_rgb(70_35_5/0.45),inset_0_0_0_1px_rgb(70_35_5/0.25)] group-focus-visible:ring-4 group-focus-visible:ring-ring"
                  style={{ backgroundImage: `linear-gradient(to bottom, rgb(255 236 200 / 0.1), rgb(255 240 210 / 0.75) 34%, rgb(255 236 200 / 0.12) 62%, rgb(90 48 12 / 0.45)), ${grain}`, backgroundColor: "#cf9f69" }}
                />
                <Rubber label={label} note={note} className="invisible" />
                <span aria-hidden className="absolute inset-0 -top-0.5 grid place-items-center text-base font-semibold tracking-[0.08em] text-[#5a3414] uppercase [text-shadow:0_1px_0_rgb(255_240_215/0.6)]">
                  {label}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
