"use client";

import * as React from "react";
import { ArrowUpIcon, XmarkIcon } from "@healing-icons/react";
import { MediaStopIcon, MicrophoneIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

export interface VoicePebbleProps extends Omit<React.ComponentProps<"button">, "children"> {
  state?: VoiceState;
  /** How loud it is right now, from 0 to 1: a number, or a function read once a frame. */
  level?: number | (() => number);
  /** Width and height, in pixels. */
  size?: number;
  /** How many rings of sound are on screen at once. */
  rings?: number;
  /** Seconds for a ring to cross from edge to pebble. */
  travel?: number;
  /** What pressing it does in each state, for screen readers. */
  labels?: Partial<Record<VoiceState, string>>;
}

const LABELS: Record<VoiceState, string> = { idle: "Start talking", listening: "Send what you said", thinking: "Cancel", speaking: "Stop the answer" };
const ICONS = { idle: MicrophoneIcon, listening: ArrowUpIcon, thinking: XmarkIcon, speaking: MediaStopIcon };
const POINTS = 40;

/** A smooth closed line through points around the middle of a 200 by 200 box. */
function outline(radius: (angle: number) => number) {
  const at = Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * Math.PI * 2;
    const r = radius(angle);
    return [100 + Math.cos(angle) * r, 100 + Math.sin(angle) * r];
  });
  const middle = (i: number) => {
    const [a, b] = [at[i % POINTS], at[(i + 1) % POINTS]];
    return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  };
  return `M${middle(POINTS - 1)}${at.map((point, i) => `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${middle(i)}`).join("")}Z`;
}

/** A stone that hears and speaks. Sound comes in as rings while you talk, and goes out as rings when it answers. */
export function VoicePebble({ ref, state = "idle", level = 0, size = 240, rings = 9, travel = 1.8, labels, className, style, ...props }: VoicePebbleProps) {
  const root = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const now = React.useRef({ state, level, travel });
  const redraw = React.useRef<() => void>(() => {});
  const Icon = ICONS[state];

  React.useEffect(() => {
    now.current = { state, level, travel };
    redraw.current();
  }, [state, level, travel]);

  React.useEffect(() => {
    const host = root.current;
    if (!host) return;
    const stone = host.querySelector<SVGPathElement>("[data-stone]")!;
    const lines = Array.from(host.querySelectorAll<SVGPathElement>("[data-ring]"));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Loudness over the last few seconds, 60 values a second. Each ring shows the moment it was made.
    const heard = new Float32Array(600);
    let head = 0;
    let frame = 0;
    let last = 0;
    let time = 0;
    let visible = true;
    let carry = 0;
    const mix = { idle: 1, listening: 0, thinking: 0, speaking: 0 };
    let swell = 0;

    const paint = () => {
      const { travel } = now.current;
      const flow = mix.listening + mix.speaking;
      const inward = mix.listening > mix.speaking;
      const breathe = Math.sin(time * 1.6) * 0.025 * (1 - mix.thinking);
      const turn = time * 1.9 * mix.thinking;
      const base = 41 * (1 + breathe + swell * 0.16);
      // Never a perfect circle: one soft flat side, and longer while it turns a thought over.
      const shape = (angle: number, loose: number) =>
        1 + (0.055 + mix.thinking * 0.13) * Math.cos(2 * (angle - turn) + 0.6) + 0.03 * Math.cos(3 * (angle - turn) + time * 0.5) + loose * Math.cos(5 * angle + time * 1.3);
      stone.setAttribute("d", outline((angle) => base * shape(angle, swell * 0.02)));
      lines.forEach((line, i) => {
        const age = ((i + ((time / travel) * lines.length) % 1) / lines.length) % 1;
        const past = heard[(head - 1 - Math.round(age * travel * 60) + 1200) % 600];
        const out = inward ? 1 - age : age;
        const loud = Math.min(1, past);
        line.setAttribute("d", outline((angle) => (49 + out * 47) * (1 + (shape(angle, loud * 0.012) - 1) * (1 - out * 0.75))));
        line.setAttribute("stroke-width", (0.6 + loud * 4.6 * (1 - out * 0.55)).toFixed(2));
        // Rings fade at both ends, so none of them pops in or out.
        const ends = Math.min(1, age * 6, (1 - age) * 4);
        line.setAttribute("opacity", (flow * ends * (0.12 + loud * 0.75) * (1 - out * 0.45)).toFixed(3));
      });
    };
    const tick = (at: number) => {
      const step = Math.min(at - last, 1000) / 1000;
      last = at;
      time += step;
      const { state, level } = now.current;
      const raw = state === "listening" || state === "speaking" ? Math.max(0, typeof level === "function" ? level() : level) : 0;
      for (const key of Object.keys(mix) as VoiceState[]) mix[key] += ((state === key ? 1 : 0) - mix[key]) * (1 - Math.exp(-step * 7));
      carry += step * 60;
      for (; carry >= 1; carry--) {
        heard[head] = raw;
        head = (head + 1) % 600;
      }
      // The stone moves with its own voice at once, and with yours when the ring reaches it.
      const felt = state === "listening" ? heard[(head - Math.round(now.current.travel * 60) + 1200) % 600] : raw;
      swell += (Math.min(1, felt) - swell) * (1 - Math.exp(-step * 14));
      paint();
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (still.matches) {
        // A still picture for each state: rings of a made-up sentence.
        for (const key of Object.keys(mix) as VoiceState[]) mix[key] = now.current.state === key ? 1 : 0;
        heard.forEach((_, i) => (heard[i] = 0.35 + 0.35 * Math.sin(i * 0.11) * Math.cos(i * 0.043)));
        time = 1;
        paint();
      } else if (visible && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    redraw.current = () => still.matches && sync();
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    seen.observe(host);
    still.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      still.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [rings]);

  return (
    <button
      ref={root}
      type="button"
      aria-label={labels?.[state] ?? LABELS[state]}
      className={cn("group/pebble relative grid shrink-0 place-items-center rounded-full outline-none [-webkit-tap-highlight-color:transparent]", className)}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      <svg viewBox="0 0 200 200" aria-hidden className="absolute inset-0 size-full">
        <g fill="none" stroke="currentColor">
          {Array.from({ length: Math.max(1, Math.round(rings)) }, (_, i) => (
            <path key={i} data-ring opacity={0} />
          ))}
        </g>
        <path
          data-stone
          fill="currentColor"
          d="M141 100Q141 123 121 134Q100 146 79 134Q59 123 59 100Q59 77 79 66Q100 54 121 66Q141 77 141 100Z"
          className="origin-center transition-[scale] duration-200 ease-out group-active/pebble:scale-94 motion-reduce:transition-none"
        />
      </svg>
      <span className="absolute size-[42%] rounded-full group-focus-visible/pebble:ring-3 group-focus-visible/pebble:ring-ring group-focus-visible/pebble:ring-offset-4 group-focus-visible/pebble:ring-offset-background" />
      <span key={state} className="relative text-background transition-[opacity,scale] duration-200 motion-reduce:transition-none starting:scale-50 starting:opacity-0">
        <Icon size={Math.round(Math.max(18, size * 0.105))} />
      </span>
    </button>
  );
}

/** Reads the microphone while `on` is true. Pass `read` to the pebble as its level. */
export function useMicLevel(on: boolean) {
  const loud = React.useRef(0);
  const [blocked, setBlocked] = React.useState(false);

  React.useEffect(() => {
    if (!on) return;
    let stopped = false;
    let frame = 0;
    let stream: MediaStream | undefined;
    let audio: AudioContext | undefined;
    const listen = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (stopped) return stream.getTracks().forEach((track) => track.stop());
        setBlocked(false);
        audio = new AudioContext();
        const meter = audio.createAnalyser();
        meter.fftSize = 1024;
        audio.createMediaStreamSource(stream).connect(meter);
        const wave = new Float32Array(meter.fftSize);
        const read = () => {
          meter.getFloatTimeDomainData(wave);
          const power = Math.sqrt(wave.reduce((sum, value) => sum + value * value, 0) / wave.length);
          // Speech sits between about -50 and -15 decibels.
          loud.current = Math.min(1, Math.max(0, (20 * Math.log10(power + 1e-6) + 50) / 35));
          frame = requestAnimationFrame(read);
        };
        read();
      } catch {
        if (!stopped) setBlocked(true);
      }
    };
    void listen();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
      void audio?.close();
      loud.current = 0;
    };
  }, [on]);

  const read = React.useCallback(() => loud.current, []);
  return { read, blocked };
}
