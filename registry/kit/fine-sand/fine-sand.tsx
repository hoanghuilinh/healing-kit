"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FineSandProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** What is written. With more than one, the wind takes the sand from each to the next. */
  lines: string[];
  /** Seconds each line stays. */
  stay?: number;
  /** Size of a grain in large type, in pixels. Small type gets finer sand. */
  grain?: number;
  /** How far the pointer pushes the sand, in pixels. */
  reach?: number;
  /** Strength of the wind between two lines. */
  wind?: number;
  /** Colors mixed into the sand. Without them it takes the color of the text. */
  colors?: string[];
}

/** Words made of loose grains. Your pointer brushes them aside, and the wind carries them to the next line. */
export function FineSand({ ref, lines, stay = 4, grain = 1.6, reach = 70, wind = 1, colors, className, ...props }: FineSandProps) {
  const host = React.useRef<HTMLSpanElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const [at, setAt] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  const show = React.useRef<(line: number) => void>(() => {});
  const shades = JSON.stringify(colors ?? []);
  const words = JSON.stringify(lines);

  React.useEffect(() => {
    const node = host.current!;
    const board = canvas.current!;
    const pen = board.getContext("2d")!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    // x, y, speed x, speed y, home x, home y, moment to leave, strength
    const SIZE = 8;
    let sand = new Float32Array();
    let tones = new Uint32Array();
    let [wide, tall, sharp, edge, side, frame, last, clock] = [0, 0, 1, 0, 0, 0, 0, 0];
    let picture: ImageData | null = null;
    let pixels = new Uint32Array();
    let [seen, line, size] = [true, 0, grain];
    const hand = { x: -999, y: -999, on: false };

    /** Every spot a grain could lie for one line, read from a drawing of the real text. */
    const read = (index: number) => {
      const text = node.querySelectorAll<HTMLElement>("[data-line]")[index];
      const style = getComputedStyle(text);
      const frameBox = node.getBoundingClientRect();
      const sheet = document.createElement("canvas");
      [sheet.width, sheet.height] = [Math.ceil(wide * 2), Math.ceil(tall * 2)];
      const ink = sheet.getContext("2d", { willReadFrequently: true })!;
      ink.scale(2, 2);
      ink.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ink.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
      const range = document.createRange();
      const letters = text.firstChild!;
      for (const match of (letters.textContent ?? "").matchAll(/\S+/g)) {
        range.setStart(letters, match.index);
        range.setEnd(letters, match.index + match[0].length);
        const box = range.getClientRects()[0];
        if (box) ink.fillText(match[0], box.left - frameBox.left + side, box.top - frameBox.top + edge + (box.height + ink.measureText("x").fontBoundingBoxAscent - ink.measureText("x").fontBoundingBoxDescent) / 2);
      }
      const { data, width, height } = ink.getImageData(0, 0, sheet.width, sheet.height);
      const spots: number[] = [];
      for (let y = 0; y < height; y += size * 2)
        for (let x = 0; x < width; x += size * 2) {
          const strength = data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3];
          if (strength > 90) spots.push(x / 2, y / 2);
        }
      return spots;
    };
    const tint = () => {
      const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const list = JSON.parse(shades) as string[];
      const palette = (list.length ? list : [getComputedStyle(node).color]).map((color) => {
        probe.fillStyle = color === "currentColor" ? getComputedStyle(node).color : color;
        probe.fillRect(0, 0, 1, 1);
        const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
        return (b << 16) | (g << 8) | r;
      });
      tones = Uint32Array.from({ length: sand.length / SIZE }, (_, i) => palette[(i * 7919) % palette.length]);
    };
    /** Gives every grain a new home. Spare ones share a spot, so nothing pops in or out. */
    const settle = (index: number, jump: boolean) => {
      const spots = read(index);
      const many = spots.length / 2;
      if (!many) return;
      if (!sand.length) sand = new Float32Array(many * SIZE);
      if (many > sand.length / SIZE) {
        // More words, more sand: the new grains start inside the old ones.
        const [old, count] = [sand, sand.length / SIZE];
        sand = new Float32Array(many * SIZE);
        for (let i = 0; i < many; i++) sand.set(old.subarray((i % count) * SIZE, (i % count) * SIZE + SIZE), i * SIZE);
      }
      tint();
      const count = sand.length / SIZE;
      for (let i = 0; i < count; i++) {
        const spot = i < many ? i : Math.floor(((i * 0.61803) % 1) * many);
        const k = i * SIZE;
        const loose = (seed: number) => (((Math.sin(i * seed) * 43758.5) % 1) - 0.5) * size * 0.6;
        sand[k + 4] = spots[spot * 2] + loose(12.9);
        sand[k + 5] = spots[spot * 2 + 1] + loose(78.2);
        sand[k + 7] = 0.7 + 0.3 * Math.abs(Math.sin(i * 3.7));
        if (jump) [sand[k], sand[k + 1], sand[k + 2], sand[k + 3], sand[k + 6]] = [sand[k + 4], sand[k + 5], 0, 0, 0];
        else sand[k + 6] = clock + (sand[k] / wide) * 0.7 + Math.random() * 0.25;
      }
    };

    const draw = () => {
      if (!picture) return;
      pixels.fill(0);
      const [across, down] = [board.width, board.height];
      const dot = Math.max(1, Math.ceil(size * sharp));
      for (let i = 0, k = 0; k < sand.length; i++, k += SIZE) {
        const [x, y] = [Math.round(sand[k] * sharp), Math.round(sand[k + 1] * sharp)];
        if (x < 0 || y < 0 || x + dot >= across || y + dot >= down) continue;
        const tone = tones[i] | (Math.round(sand[k + 7] * 255) << 24);
        for (let b = 0; b < dot; b++) for (let a = 0; a < dot; a++) pixels[(y + b) * across + x + a] = tone;
      }
      pen.putImageData(picture, 0, 0);
    };
    const step = (now: number) => {
      const whole = Math.min(0.5, Math.max(0, now - last) / 1000);
      last = now;
      const steps = Math.max(1, Math.ceil(whole / 0.017));
      const by = whole / steps;
      let stir = hand.on;
      for (let n = 0; n < steps; n++) {
        clock += by;
        for (let k = 0; k < sand.length; k += SIZE) {
          const [x, y] = [sand[k], sand[k + 1]];
          // Time since the gust reached this grain. Before that it lies still, right after it flies, later it comes down.
          const age = clock - sand[k + 6];
          const flying = sand[k + 6] > 0 && age > 0 && age < 0.55;
          const waiting = sand[k + 6] > 0 && age <= 0;
          let [ax, ay] = [0, 0];
          if (flying) {
            ax = (620 + 420 * Math.sin(k * 1.7)) * wind;
            ay = (Math.sin(x * 0.021 + clock * 5 + k) * 520 - 190) * wind;
          } else if (!waiting) {
            const grip = sand[k + 6] > 0 ? Math.min(1, (age - 0.55) * 2.2) : 1;
            ax = (sand[k + 4] - x) * 95 * grip;
            ay = (sand[k + 5] - y) * 95 * grip;
          }
          const [dx, dy] = [x - hand.x, y - hand.y];
          const near = dx * dx + dy * dy;
          if (hand.on && near < reach * reach) {
            const far = Math.sqrt(near) || 1;
            const push = (1 - far / reach) * 9000;
            ax += (dx / far) * push;
            ay += (dy / far) * push;
          }
          const drag = Math.exp(-by * (flying ? 2.2 : 13));
          sand[k + 2] = (sand[k + 2] + ax * by) * drag;
          sand[k + 3] = (sand[k + 3] + ay * by) * drag;
          sand[k] += sand[k + 2] * by;
          sand[k + 1] += sand[k + 3] * by;
          if (waiting || Math.abs(sand[k + 2]) + Math.abs(sand[k + 3]) > 1.5) stir = true;
        }
      }
      draw();
      frame = stir ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (frame || !seen || document.hidden) return;
      if (calm.matches) return draw();
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    show.current = (index) => {
      line = index;
      settle(index, calm.matches);
      wake();
    };

    const fit = () => {
      // In a closed tab there is no room yet. Opening it brings us back here.
      if (!node.offsetWidth) return;
      const type = parseFloat(getComputedStyle(node).fontSize);
      size = grain * Math.min(1.25, Math.max(0.6, type / 110));
      // Room around the words, so flying sand is not cut off right at the letters.
      edge = Math.round(type * 0.6);
      // To the sides only as far as the page goes, or the page would scroll sideways.
      const { left, right } = node.getBoundingClientRect();
      side = Math.max(0, Math.floor(Math.min(edge, left, document.documentElement.clientWidth - right)));
      sharp = Math.min(2, window.devicePixelRatio);
      [wide, tall] = [node.offsetWidth + side * 2, node.offsetHeight + edge * 2];
      board.style.inset = `${-edge}px ${-side}px`;
      board.style.width = `${wide}px`;
      board.style.height = `${tall}px`;
      [board.width, board.height] = [Math.round(wide * sharp), Math.round(tall * sharp)];
      picture = pen.createImageData(board.width, board.height);
      pixels = new Uint32Array(picture.data.buffer);
      sand = new Float32Array();
      settle(line, true);
      draw();
      setReady(true);
    };
    let gone = false;
    const resize = new ResizeObserver(() => document.fonts.ready.then(() => gone || fit()));
    resize.observe(node);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      wake();
    });
    watch.observe(node);
    const theme = new MutationObserver(() => {
      tint();
      draw();
    });
    theme.observe(document.documentElement, { attributeFilter: ["class", "data-theme", "style"] });
    const move = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      Object.assign(hand, { x: event.clientX - box.left + side, y: event.clientY - box.top + edge, on: true });
      if (!calm.matches) wake();
    };
    const leave = () => (hand.on = false);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("pointercancel", leave);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      theme.disconnect();
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("pointercancel", leave);
    };
  }, [words, grain, reach, wind, shades]);

  React.useEffect(() => {
    if (lines.length < 2 || stay <= 0) return;
    const node = host.current!;
    const timer = setInterval(() => {
      const box = node.getBoundingClientRect();
      if (document.hidden || box.bottom < 0 || box.top > window.innerHeight || node.matches(":hover")) return;
      setAt((now) => (now + 1) % lines.length);
    }, stay * 1000);
    return () => clearInterval(timer);
  }, [lines.length, stay]);
  React.useEffect(() => {
    if (ready) show.current(at);
  }, [at, ready]);

  return (
    <span ref={host} className={cn("relative inline-grid", className)} {...props}>
      {lines.map((text, i) => (
        // The real words stay where they are, only see-through, so they can still be read out, selected and printed.
        <span
          key={i}
          data-line=""
          className={cn("col-start-1 row-start-1", ready ? "[-webkit-text-fill-color:transparent] print:[-webkit-text-fill-color:currentColor]" : i > 0 && "opacity-0", i > 0 && "pointer-events-none select-none print:hidden")}
        >
          {`${text} `}
        </span>
      ))}
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute max-w-none print:hidden" />
    </span>
  );
}
