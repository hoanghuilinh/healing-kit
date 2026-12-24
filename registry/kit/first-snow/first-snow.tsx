"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FirstSnowProps extends React.ComponentProps<"div"> {
  /** How hard it snows. 1 is a quiet evening, 3 is a storm, and 0 leaves only what already lies there. */
  amount?: number;
  /** Which way it blows. Below zero is to the left, above zero to the right. */
  wind?: number;
  /** Width of the closest flakes, in pixels. */
  size?: number;
  /** How deep it may lie on top of things, in pixels. */
  deep?: number;
  /** Whether it also covers the ground, along the bottom edge. */
  ground?: boolean;
}

/** Something snow can lie on: how high its top is in every column of one pixel, and how much lies there. */
interface Ledge {
  node?: Element;
  left: number;
  /** Infinity where there is nothing to lie on. */
  top: Float32Array;
  /** What a column can hold. Less towards an edge, so the snow ends in a soft lip. */
  most: Float32Array;
  lies: Float32Array;
}
interface Flake {
  x: number;
  y: number;
  /** 0 is far away, 1 is right in front of you. */
  near: number;
  vx: number;
  vy: number;
  turn: number;
  /** A piece that was knocked off, and falls like one. */
  lump?: boolean;
  /** What it was shaken off. It comes down in front of that, and does not land on it again. */
  past?: Ledge;
}

/** Snow does not stay on anything steeper than this. */
const STEEP = 1.35;
/** From the bottom of a layer to the top: how much of the shade is left in it. */
const SHADES = [[0, 34], [0.14, 22], [0.28, 11], [0.46, 0]];

function ledge(left: number, top: Float32Array, deep: number, filled: number, node?: Element): Ledge {
  const wide = top.length;
  const holds = (i: number) => i >= 0 && i < wide && top[i] < Infinity && !(Math.abs((top[i + 1] ?? top[i]) - (top[i - 1] ?? top[i])) > STEEP * 2 && top[i + 1] < Infinity && top[i - 1] < Infinity);
  const edge = new Float32Array(wide);
  for (let i = 0; i < wide; i++) edge[i] = holds(i) ? (i ? edge[i - 1] : 0) + 1 : 0;
  for (let i = wide - 1, run = 0; i >= 0; i--) edge[i] = Math.min(edge[i], (run = edge[i] ? run + 1 : 0));
  const most = edge.map((far) => deep * Math.sqrt(1 - (1 - Math.min(1, far / (deep * 1.3))) ** 2));
  return { node, left, top, most, lies: most.map((all, i) => all * filled * (0.86 + 0.14 * Math.sin(i * 0.05 + left))) };
}

/** Puts the snow of an old outline on a new one: every spot keeps its share of what it can hold. */
function moveOver(was: Ledge, now: Ledge) {
  now.lies = now.lies.map((filled, i) => {
    const at = Math.round((i * was.top.length) / now.top.length);
    let [lies, most] = [0, 0];
    for (let k = Math.max(0, at - 6); k <= Math.min(was.top.length - 1, at + 6); k++) [lies, most] = [lies + was.lies[k], most + was.most[k]];
    return most ? (now.most[i] * lies) / most : filled;
  });
}

/** Finds the tops of everything marked with `data-snow`: the letters of a text, or the outline of a box. */
function survey(root: HTMLElement, deep: number, filled: number) {
  const frame = root.getBoundingClientRect();
  const found: Ledge[] = [];
  const sheet = document.createElement("canvas");
  const ink = sheet.getContext("2d", { willReadFrequently: true })!;
  for (const node of root.querySelectorAll<HTMLElement>("[data-snow]")) {
    const style = getComputedStyle(node);
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const bare = style.backgroundImage === "none" && /^(transparent|.*[,/] 0\))$/.test(style.backgroundColor) && !parseFloat(style.borderTopWidth);
    if (!bare || node.matches("img, video, canvas, svg, picture")) {
      const round = (corner: string) => Math.min(parseFloat(corner) || 0, box.width / 2, box.height / 2);
      const [first, last] = [round(style.borderTopLeftRadius), round(style.borderTopRightRadius)];
      const top = Float32Array.from({ length: Math.floor(box.width) }, (_, i) => {
        const [r, into] = i < first ? [first, first - i] : i > box.width - last ? [last, i - box.width + last] : [0, 0];
        return box.top - frame.top + r - Math.sqrt(Math.max(0, r * r - into * into));
      });
      found.push(ledge(box.left - frame.left, top, deep, filled, node));
      continue;
    }
    // A text: every line is drawn on its own, and read back from above.
    const lines = new Map<number, { letter: string; at: DOMRect; font: string }[]>();
    const words = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (words.nextNode()) {
      const text = words.currentNode;
      const look = getComputedStyle(text.parentElement!);
      let from = 0;
      for (const letter of text.textContent ?? "") {
        range.setStart(text, from);
        range.setEnd(text, (from += letter.length));
        const at = range.getClientRects()[0];
        if (!letter.trim() || !at?.width) continue;
        const line = Math.round(at.top / 4);
        if (!lines.has(line)) lines.set(line, []);
        lines.get(line)!.push({ letter: look.textTransform === "uppercase" ? letter.toUpperCase() : letter, at, font: `${look.fontStyle} ${look.fontWeight} ${look.fontSize} ${look.fontFamily}` });
      }
    }
    for (const line of lines.values()) {
      const [left, right] = [Math.floor(Math.min(...line.map(({ at }) => at.left))) - 2, Math.ceil(Math.max(...line.map(({ at }) => at.right))) + 2];
      const { top, height } = line[0].at;
      const [wide, tall] = [right - left, Math.ceil(height * 1.3)];
      [sheet.width, sheet.height] = [wide * 2, tall * 2];
      ink.setTransform(2, 0, 0, 2, 0, 0);
      for (const { letter, at, font } of line) {
        ink.font = font;
        const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ink.measureText(letter);
        ink.fillText(letter, at.left - left, height * 0.15 + (at.height + up - down) / 2);
      }
      const { data } = ink.getImageData(0, 0, wide * 2, tall * 2);
      const tops = Float32Array.from({ length: wide }, (_, x) => {
        for (let y = 0; y < tall * 2; y++) if (data[(y * wide * 2 + x * 2) * 4 + 3] > 110) return top - frame.top - height * 0.15 + y / 2;
        return Infinity;
      });
      found.push(ledge(left - frame.left, tops, Math.min(deep, height * 0.15), filled, node));
    }
  }
  return found;
}

/** Snow that comes down behind and in front of your content, and stays on whatever you mark with `data-snow`. */
export function FirstSnow({ amount = 1, wind = 0.4, size = 7, deep = 14, ground = true, className, children, ref, ...props }: FirstSnowProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const now = React.useEffectEvent(() => ({ amount, wind, size }));

  React.useEffect(() => {
    const host = root.current!;
    const [far, laid, close] = Array.from(host.querySelectorAll<HTMLCanvasElement>(":scope > canvas"));
    const [behind, snow, front] = [far, laid, close].map((sheet) => sheet.getContext("2d")!);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const puff = document.createElement("canvas");
    puff.width = puff.height = 32;
    const soft = puff.getContext("2d")!;
    const fade = soft.createRadialGradient(16, 16, 0, 16, 16, 16);
    fade.addColorStop(0.35, "#fff");
    fade.addColorStop(1, "#fff0");
    soft.fillStyle = fade;
    soft.fillRect(0, 0, 32, 32);

    let ledges: Ledge[] = [];
    let flakes: Flake[] = [];
    let [wide, tall, sharp, last, frame, painted] = [0, 0, 1, 0, 0, 0];
    let [seen, fresh] = [true, true];
    const hand = { x: 0, y: 0, vx: 0, vy: 0, at: 0 };

    const measure = () => {
      [wide, tall] = [host.clientWidth, host.clientHeight];
      if (!wide || !tall) return;
      sharp = Math.min(2, window.devicePixelRatio || 1);
      // Flakes are soft anyway. Only what lies still is drawn at full sharpness.
      for (const sheet of [far, close]) [sheet.width, sheet.height] = [wide, tall];
      [laid.width, laid.height] = [wide * sharp, tall * sharp];
      const before = ledges;
      ledges = survey(host, deep, calm.matches ? 0.8 : 0.45);
      if (ground) {
        const hills = Float32Array.from({ length: wide }, (_, x) => tall + 1 - Math.sin(x * 0.004 + 2) * 2);
        const floor = ledge(0, hills, deep, 0);
        floor.most = floor.most.map((_, x) => deep * (2.9 + 1.1 * Math.sin(x * 0.0067 + 1) + 0.35 * Math.sin(x * 0.019)));
        floor.lies = floor.most.map((all) => all * 0.75);
        ledges.push(floor);
      }
      // A window that changes size, or a font that comes in late, does not bring back what somebody has brushed off.
      const turns = new Map<Element | undefined, number>();
      for (const one of ledges) {
        const turn = turns.get(one.node) ?? 0;
        turns.set(one.node, turn + 1);
        const was = before.filter(({ node }) => node === one.node)[turn];
        if (was) moveOver(was, one);
      }
      fresh = true;
    };
    const born = (): Flake => ({ x: Math.random() * wide, y: Math.random() * tall, near: Math.random() ** 1.3, vx: 0, vy: 0, turn: Math.random() * 7 });

    const paint = () => {
      snow.setTransform(sharp, 0, 0, sharp, 0, 0);
      snow.clearRect(0, 0, wide, tall);
      const white = getComputedStyle(laid).color;
      // Off the page there is no color. One last frame can still come between that and the cleanup.
      if (!white) return;
      const dune = snow.createLinearGradient(0, tall - deep * 4, 0, tall);
      dune.addColorStop(0, white);
      dune.addColorStop(1, `color-mix(in srgb, ${white}, #7f9fc0 24%)`);
      for (const { node, left, top, lies } of ledges)
        for (let from = 0; from < top.length; from++) {
          if (!(lies[from] > 0.4)) continue;
          let to = from;
          while (lies[to + 1] > 0.4) to++;
          // It throws a little shade on what it lies on, and turns from blue to white on the way up.
          for (const [part, tone] of node ? SHADES : [[0, 0]]) {
            snow.beginPath();
            for (let i = from; i <= to; i++) snow.lineTo(left + i, top[i] - lies[i] * part + (part ? 0 : 1.2));
            for (let i = to; i >= from; i--) snow.lineTo(left + i, top[i] - lies[i]);
            [snow.shadowColor, snow.shadowBlur, snow.shadowOffsetY] = part || !node ? ["transparent", 0, 0] : ["#0b1c3366", 5 * sharp, 2.5 * sharp];
            snow.fillStyle = node ? `color-mix(in srgb, ${white}, #4f7ba9 ${tone}%)` : dune;
            snow.fill();
          }
          from = to;
        }
    };
    /** Takes snow away around a spot, and lets it fall as lumps. A brushed one can land further along, a shaken one falls past. */
    const knock = (one: Ledge, from: number, to: number, share: number, vx: number, vy: number, past?: Ledge) => {
      let load = 0;
      for (let i = Math.max(0, from); i <= Math.min(one.top.length - 1, to); i++) {
        const off = one.lies[i] * share * Math.min(1, (Math.min(i - from, to - i) + 1) / 5);
        one.lies[i] -= off;
        load += off;
        if (load > 26 && flakes.length < 900) {
          flakes.push({ x: one.left + i, y: one.top[i] - one.lies[i] - 2, near: 0.5 + Math.random() * 0.3, vx: vx * (0.3 + Math.random() * 0.5) + (Math.random() - 0.5) * 60, vy: Math.min(0, vy) * 0.4 - Math.random() * 70, turn: 0, lump: true, past });
          load = 0;
        }
      }
      fresh = true;
    };

    const step = (time: number) => {
      const by = Math.min(0.05, Math.max(0, time - last) / 1000);
      last = time;
      const { amount, wind, size } = now();
      const many = Math.min(700, Math.round((amount * wide * tall) / 2300));
      const floating = flakes.reduce((sum, flake) => sum + (flake.lump ? 0 : 1), 0);
      for (let i = floating; i < many; i++) flakes.push({ ...born(), y: calm.matches || !painted ? Math.random() * tall : -10 });
      const blow = wind * 46 + Math.sin(time / 4700) * 12 + Math.sin(time / 1900) * 5;
      if (time - hand.at > 60) hand.vx = hand.vy = 0;
      behind.clearRect(0, 0, wide, tall);
      front.clearRect(0, 0, wide, tall);

      let spare = floating - many;
      flakes = flakes.filter((flake) => {
        const { near, lump } = flake;
        const before = flake.y;
        if (lump) flake.vy += 620 * by;
        else {
          // A quick hand stirs the air around it.
          const [dx, dy] = [flake.x - hand.x, flake.y - hand.y];
          const pull = Math.exp(-(dx * dx + dy * dy) / 9000) * by * 7;
          flake.vx += hand.vx * pull;
          flake.vy += hand.vy * pull;
          flake.vx *= 1 - 1.6 * by;
          flake.vy *= 1 - 1.6 * by;
        }
        flake.x += (flake.vx + (lump ? 0 : blow * (0.35 + near) + Math.sin(time / 900 + flake.turn) * 14)) * by;
        flake.y += (flake.vy + (lump ? 0 : 26 + 78 * near)) * by;
        if (lump || (near > 0.4 && near < 0.8))
          for (const one of ledges) {
            if (one === flake.past) continue;
            const i = Math.round(flake.x - one.left);
            const line = one.top[i] - one.lies[i];
            if (!(before <= line + 1 && flake.y >= line)) continue;
            for (let k = Math.max(0, i - 5); k <= Math.min(one.top.length - 1, i + 5); k++) one.lies[k] = Math.min(one.most[k], one.lies[k] + 1.7 * Math.exp(-((k - i) ** 2) / 9));
            fresh = true;
            if (lump) return false;
            flake.y = tall + 20;
          }
        if (flake.y > tall + 12 || (flake.vy < -200 && flake.y < -40)) {
          if (lump || spare-- > 0) return false;
          Object.assign(flake, born(), { y: -10 });
        }
        if (flake.x < -14) flake.x += wide + 28;
        if (flake.x > wide + 14) flake.x -= wide + 28;
        // The closest ones are out of focus.
        const blur = lump ? 0 : Math.max(0, near - 0.86) * 7;
        const r = lump ? 1.6 + near * 2 : (size / 2) * (0.3 + 0.95 * near * near + blur);
        const pen = near < 0.4 ? behind : front;
        pen.globalAlpha = lump ? 0.95 : 0.55 + Math.min(0.4, near * 0.7) - blur * 0.62;
        pen.drawImage(puff, flake.x - r, flake.y - r, r * 2, r * 2);
        return true;
      });
      // Loose snow slides from where it is high to where it is low.
      if (fresh && time - painted > 60) {
        for (const { lies, most } of ledges) for (let i = 1; i < lies.length - 1; i++) if (lies[i] > 0) lies[i] = Math.min(most[i], lies[i] + (lies[i - 1] + lies[i + 1] - 2 * lies[i]) * 0.12);
        paint();
        [fresh, painted] = [false, time || 1];
      }
      frame = calm.matches ? 0 : requestAnimationFrame(step);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!wide || !tall) return;
      if (calm.matches) {
        [flakes, painted, fresh] = [[], -99, true];
        step(0);
      } else if (seen && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };

    const move = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      const by = Math.max(8, event.timeStamp - hand.at) / 1000;
      const jump = hand.at === 0 || by > 0.12;
      const [vx, vy] = jump ? [0, 0] : [(x - hand.x) / by, (y - hand.y) / by].map((speed) => Math.max(-900, Math.min(900, speed)));
      const [from, to] = jump ? [x, x] : [Math.min(x, hand.x), Math.max(x, hand.x)];
      if (!calm.matches && Math.hypot(vx, vy) > 30)
        for (const one of ledges) {
          const i = Math.round(x - one.left);
          const line = one.top[Math.max(0, Math.min(one.top.length - 1, i))];
          const lies = one.lies[Math.max(0, Math.min(one.top.length - 1, i))];
          const surface = line < Infinity ? line : Math.min(...one.top.subarray(Math.max(0, i - 12), Math.max(0, i + 12)));
          if (y > surface - lies - 12 && y < surface + 12) knock(one, Math.round(from - one.left) - 9, Math.round(to - one.left) + 9, 0.9, vx, vy);
        }
      Object.assign(hand, { x, y, vx, vy, at: event.timeStamp });
    };
    // Press something, and what lay on it comes down.
    const shake = (event: Event) => {
      if (calm.matches) return;
      const node = (event.target as Element).closest("[data-snow]");
      for (const one of ledges) if (node && one.node === node) knock(one, -9, one.top.length + 9, 0.95, 0, 0, one);
    };

    const watch = new ResizeObserver(() => {
      measure();
      run();
    });
    watch.observe(host);
    let gone = false;
    document.fonts.ready.then(() => {
      if (gone) return;
      measure();
      run();
    });
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      run();
    });
    sight.observe(host);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", shake);
    host.addEventListener("click", shake);
    document.addEventListener("visibilitychange", run);
    calm.addEventListener("change", run);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      sight.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", shake);
      host.removeEventListener("click", shake);
      document.removeEventListener("visibilitychange", run);
      calm.removeEventListener("change", run);
    };
  }, [deep, ground]);

  const sheet = "pointer-events-none absolute inset-0 size-full";
  return (
    <div ref={root} className={cn("relative isolate overflow-hidden bg-linear-to-b from-[#6f8dab] via-[#a7bccf] to-[#dbe4ec] text-[#13202d] dark:from-[#0a121d] dark:via-[#16232f] dark:to-[#2a3c51] dark:text-white", className)} {...props}>
      <canvas aria-hidden className={cn(sheet, "-z-10")} />
      {children}
      <canvas aria-hidden className={cn(sheet, "text-white dark:text-[#e3ebf4]")} />
      <canvas aria-hidden className={sheet} />
    </div>
  );
}
