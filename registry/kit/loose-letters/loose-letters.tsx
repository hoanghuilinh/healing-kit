"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface LooseLettersProps extends Omit<React.ComponentProps<"div">, "children"> {
  children: string;
  as?: "h1" | "h2" | "h3" | "p";
  /** Place of the letter that hangs from one nail and gives it away. `false` for none. */
  nail?: number | false;
  /** Pull towards the ground. 1 is what we are used to, 0.16 is the moon. */
  gravity?: number;
  /** How much a letter springs back, from 0 to 0.8. */
  bounce?: number;
  /** The words on the button, before and after. */
  labels?: [string, string];
}

/** A stiff box around the ink of one letter. `im` and `ii` are 1 over its mass and 1 over its inertia: 0 stands still. */
interface Box {
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  w: number;
  hw: number;
  hh: number;
  im: number;
  ii: number;
}
interface Letter extends Box {
  node: HTMLElement;
  home: [number, number];
  held: boolean;
}
interface Touch {
  id: number;
  nx: number;
  ny: number;
  gap: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  mn: number;
  mt: number;
  push: number;
  rub: number;
  aim: number;
}
interface Pair {
  a: Box;
  b: Box;
  touches: Touch[];
}

/** Where two boxes touch, at most in two points. After Erin Catto, "Fast and simple physics using sequential impulses", 2006. */
function meet(a: Box, b: Box): Touch[] {
  const reach = Math.hypot(a.hw, a.hh) + Math.hypot(b.hw, b.hh);
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  if (Math.abs(dx) > reach || Math.abs(dy) > reach) return [];
  const [ca, sa, cb, sb] = [Math.cos(a.a), Math.sin(a.a), Math.cos(b.a), Math.sin(b.a)];
  const axes = [[ca, sa], [-sa, ca], [cb, sb], [-sb, cb]];
  let [best, face] = [-Infinity, 0];
  for (let i = 0; i < 4; i++) {
    const [x, y] = axes[i];
    const ra = a.hw * Math.abs(ca * x + sa * y) + a.hh * Math.abs(ca * y - sa * x);
    const rb = b.hw * Math.abs(cb * x + sb * y) + b.hh * Math.abs(cb * y - sb * x);
    const gap = Math.abs(dx * x + dy * y) - ra - rb;
    if (gap > 0) return [];
    // The side it was pressed against before wins a tie, or a pile never gets to rest.
    if (!i || gap > best * 0.95 + 0.3) [best, face] = [gap, i];
  }
  const [still, other] = face < 2 ? [a, b] : [b, a];
  const way = Math.sign(dx * axes[face][0] + dy * axes[face][1]) || 1;
  const [nx, ny] = [axes[face][0] * way, axes[face][1] * way];
  const [fx, fy] = face < 2 ? [nx, ny] : [-nx, -ny];
  const [tx, ty] = axes[face ^ 1];
  const [front, side] = face % 2 ? [still.hh, still.hw] : [still.hw, still.hh];
  // The side of the other box that faces this one, cut off where this one ends.
  const [co, so] = face < 2 ? [cb, sb] : [ca, sa];
  const [lx, ly] = [-(fx * co + fy * so), -(fy * co - fx * so)];
  const ends = (Math.abs(lx) > Math.abs(ly) ? [[Math.sign(lx) * other.hw, -other.hh], [Math.sign(lx) * other.hw, other.hh]] : [[-other.hw, Math.sign(ly) * other.hh], [other.hw, Math.sign(ly) * other.hh]]).map(([x, y]) => {
    const [px, py] = [other.x + x * co - y * so - still.x, other.y + x * so + y * co - still.y];
    return { along: px * tx + py * ty, out: px * fx + py * fy };
  });
  if (ends[0].along > ends[1].along) ends.reverse();
  const [from, to] = ends;
  if (from.along > side || to.along < -side) return [];
  const slope = (to.out - from.out) / (to.along - from.along || 1);
  return [Math.max(from.along, -side), Math.min(to.along, side)].flatMap((along, i) => {
    const gap = from.out + (along - from.along) * slope - front;
    if (gap > 0) return [];
    const [px, py] = [still.x + tx * along + fx * front, still.y + ty * along + fy * front];
    return [{ id: face * 2 + i, nx, ny, gap, ax: px - a.x, ay: py - a.y, bx: px - b.x, by: py - b.y, mn: 0, mt: 0, push: 0, rub: 0, aim: 0 }];
  });
}
const kick = ({ a, b }: Pair, { ax, ay, bx, by }: Touch, px: number, py: number) => {
  a.vx -= px * a.im;
  a.vy -= py * a.im;
  a.w -= a.ii * (ax * py - ay * px);
  b.vx += px * b.im;
  b.vy += py * b.im;
  b.w += b.ii * (bx * py - by * px);
};
const slip = ({ a, b }: Pair, { ax, ay, bx, by }: Touch) => [b.vx - b.w * by - a.vx + a.w * ay, b.vy + b.w * bx - a.vy - a.w * ax];

/** One step for everything that is loose. `known` remembers how hard things pressed on each other a moment ago. */
function step(boxes: Box[], known: Map<string, Touch[]>, dt: number, pull: number, bounce: number, hit: (box: Box) => void) {
  const pairs: (Pair & { key: string })[] = [];
  for (const box of boxes) if (box.im) box.vy += pull * dt;
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i], boxes[j]];
      if (!a.im && !b.im) continue;
      const touches = meet(a, b);
      if (touches.length) pairs.push({ a, b, touches, key: `${i} ${j}` });
    }
  }
  for (const pair of pairs) {
    const { a, b, touches } = pair;
    for (const touch of touches) {
      const { nx, ny, ax, ay, bx, by } = touch;
      const mass = (x: number, y: number) => 1 / (a.im + b.im + a.ii * (ax * y - ay * x) ** 2 + b.ii * (bx * y - by * x) ** 2);
      const [vx, vy] = slip(pair, touch);
      const speed = vx * nx + vy * ny;
      // Something that is still held comes off when it is hit hard enough.
      if (speed < -260) for (const box of [a, b]) if (!box.im) hit(box);
      [touch.mn, touch.mt] = [mass(nx, ny), mass(ny, -nx)];
      touch.aim = Math.min(400, (-0.18 / dt) * Math.min(0, touch.gap + 0.6)) + (speed < -90 ? -speed * bounce : 0);
    }
  }
  // Only now, when every speed is known: start from how hard things pressed on each other a moment ago.
  const before = new Map(known);
  known.clear();
  for (const pair of pairs) {
    known.set(pair.key, pair.touches);
    for (const touch of pair.touches) {
      const old = before.get(pair.key)?.find((one) => one.id === touch.id);
      if (!old) continue;
      [touch.push, touch.rub] = [old.push, old.rub];
      kick(pair, touch, touch.nx * old.push + touch.ny * old.rub, touch.ny * old.push - touch.nx * old.rub);
    }
  }
  for (let round = 0; round < 10; round++) {
    for (const pair of pairs) {
      for (const touch of pair.touches) {
        const { nx, ny } = touch;
        let [vx, vy] = slip(pair, touch);
        const push = Math.max(0, touch.push + touch.mn * (touch.aim - (vx * nx + vy * ny)));
        kick(pair, touch, nx * (push - touch.push), ny * (push - touch.push));
        touch.push = push;
        [vx, vy] = slip(pair, touch);
        const most = push * 0.45;
        const rub = Math.max(-most, Math.min(most, touch.rub - touch.mt * (vx * ny - vy * nx)));
        kick(pair, touch, ny * (rub - touch.rub), -nx * (rub - touch.rub));
        touch.rub = rub;
      }
    }
  }
  for (const box of boxes) {
    if (!box.im) continue;
    const speed = Math.hypot(box.vx, box.vy);
    if (speed > 3200) [box.vx, box.vy] = [(box.vx / speed) * 3200, (box.vy / speed) * 3200];
    box.x += box.vx * dt;
    box.y += box.vy * dt;
    box.a += box.w * dt;
    box.w *= 1 - 0.4 * dt;
  }
}

/** Words that are only just holding on. Touch a letter and it falls, takes others with it, and lies there to be thrown around. */
export function LooseLetters({ ref, children, as: Tag = "h2", nail = children.length - 1, gravity = 1, bounce = 0.25, labels = ["Let them fall", "Put them back"], className, ...props }: LooseLettersProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const text = React.useRef<HTMLHeadingElement>(null);
  const layer = React.useRef<HTMLDivElement>(null);
  const act = React.useRef<(fall: boolean) => void>(undefined);
  const [fallen, setFallen] = React.useState(false);
  const [calm, setCalm] = React.useState(false);
  const world = React.useEffectEvent(() => ({ pull: 2600 * gravity, bounce: Math.max(0, Math.min(0.8, bounce)) }));

  React.useEffect(() => {
    const [room, words, sheet] = [root.current!, text.current!, layer.current!];
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = new AbortController();
    const { signal } = stop;
    const known = new Map<string, Touch[]>();
    let letters: Letter[] = [];
    let walls: Box[] = [];
    let [frame, last, spare, rest, seen, size] = [0, 0, 0, 0, true, ""];
    /** Letters that are about to let go, each with the time it still holds on. */
    let going: [Letter, number][] = [];
    let hand: { letter: Letter; x: number; y: number; gx: number; gy: number; id: number } | undefined;

    const draw = (letter: Letter) => (letter.node.style.transform = `translate(${(letter.x - letter.home[0]).toFixed(2)}px,${(letter.y - letter.home[1]).toFixed(2)}px) rotate(${letter.a.toFixed(4)}rad)`);
    const free = (letter: Letter) => {
      if (!letter.held) return;
      const mass = (letter.hw * letter.hh) / 400;
      [letter.held, letter.im, letter.ii] = [false, 1 / mass, 3 / (mass * (letter.hw ** 2 + letter.hh ** 2))];
      letter.node.style.animation = "";
      setFallen(true);
    };

    /** Takes the words apart: a copy of every letter, exactly where it was set, and the size of its ink. */
    const set = () => {
      cancelAnimationFrame(frame);
      [frame, hand, going] = [0, undefined, []];
      known.clear();
      setFallen(false);
      sheet.replaceChildren();
      letters = [];
      const box = room.getBoundingClientRect();
      size = `${room.clientWidth} ${room.clientHeight}`;
      const [w, h, far] = [box.width, box.height, 4000];
      const wall = (x: number, y: number): Box => ({ x, y, a: 0, vx: 0, vy: 0, w: 0, hw: far, hh: far, im: 0, ii: 0 });
      // Round corners cut off a letter that lies in one, so the walls stand in as far as the curve does.
      const inset = Math.min(w / 4, 0.3 * parseFloat(getComputedStyle(room).borderBottomLeftRadius)) || 0;
      walls = [wall(w / 2, h + far - inset), wall(inset - far, h / 2), wall(w + far - inset, h / 2), wall(w / 2, -far)];
      const node = words.firstChild;
      words.style.opacity = "";
      if (quiet.matches || !node || !w) return;
      const look = getComputedStyle(words);
      const pen = document.createElement("canvas").getContext("2d")!;
      pen.font = `${look.fontStyle} ${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
      const range = document.createRange();
      let at = 0;
      for (const sign of node.textContent!) {
        range.setStart(node, at);
        range.setEnd(node, (at += sign.length));
        if (!sign.trim()) continue;
        const spot = range.getBoundingClientRect();
        const ink = pen.measureText(sign);
        const base = spot.top + (spot.height + ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 - box.top;
        const [left, right] = [spot.left - box.left - ink.actualBoundingBoxLeft, spot.left - box.left + ink.actualBoundingBoxRight];
        const [top, bottom] = [base - ink.actualBoundingBoxAscent, base + ink.actualBoundingBoxDescent];
        const copy = document.createElement("span");
        const [x, y] = [(left + right) / 2, (top + bottom) / 2];
        copy.textContent = sign;
        Object.assign(copy.style, { left: `${spot.left - box.left}px`, top: `${spot.top - box.top}px`, lineHeight: `${spot.height}px`, transformOrigin: `${x - spot.left + box.left}px ${y - spot.top + box.top}px` });
        sheet.append(copy);
        letters.push({ node: copy, home: [x, y], held: true, x, y, a: 0, vx: 0, vy: 0, w: 0, hw: Math.max(2, (right - left) / 2), hh: Math.max(2, (bottom - top) / 2), im: 0, ii: 0 });
      }
      words.style.opacity = "0";
      const hanging = nail === false ? undefined : letters[children.slice(0, nail).replace(/\s/g, "").length];
      // The nail is at the top right, so the letter swings away from the one before it.
      if (hanging) Object.assign(hanging.node.style, { transformOrigin: `${hanging.home[0] + hanging.hw * 0.7 - parseFloat(hanging.node.style.left)}px ${hanging.home[1] - hanging.hh * 0.9 - parseFloat(hanging.node.style.top)}px`, animation: "loose-letters 2.6s ease-in-out infinite alternate" });
    };

    const tick = (now: number) => {
      const { pull, bounce } = world();
      spare = Math.min(0.05, spare + (now - last) / 1000);
      last = now;
      const boxes = [...walls, ...letters];
      for (const dt = 1 / 120; spare >= dt; spare -= dt) {
        going = going.filter((one) => {
          if ((one[1] -= dt) > 0) return true;
          free(one[0]);
          [one[0].vx, one[0].w] = [(Math.random() - 0.5) * 90, (Math.random() - 0.5) * 2.4];
        });
        if (hand) {
          // The letter follows the finger from the point where it was taken, so it dangles.
          const { letter, x, y, gx, gy } = hand;
          const [c, s] = [Math.cos(letter.a), Math.sin(letter.a)];
          const [rx, ry] = [gx * c - gy * s, gx * s + gy * c];
          const [ex, ey] = [(x - letter.x - rx) * 26 - (letter.vx - letter.w * ry), (y - letter.y - ry) * 26 - (letter.vy + letter.w * rx) - pull * dt];
          const [xx, yy, xy] = [letter.im + letter.ii * ry * ry, letter.im + letter.ii * rx * rx, -letter.ii * rx * ry];
          const det = xx * yy - xy * xy;
          const [px, py] = [(yy * ex - xy * ey) / det, (xx * ey - xy * ex) / det];
          letter.vx += px * letter.im;
          letter.vy += py * letter.im;
          letter.w = (letter.w + letter.ii * (rx * py - ry * px)) * 0.97;
        }
        step(boxes, known, dt, pull, bounce, (box) => letters.includes(box as Letter) && free(box as Letter));
      }
      let busy = Boolean(hand || going.length);
      for (const letter of letters) {
        if (letter.held) continue;
        draw(letter);
        if (Math.abs(letter.vx) + Math.abs(letter.vy) + Math.abs(letter.w) * letter.hh > 14) busy = true;
      }
      rest = busy ? 0 : rest + 1;
      frame = seen && rest < 40 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      rest = 0;
      if (frame || !seen) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    act.current = (fall) => {
      if (fall) {
        going = letters.map((letter) => [letter, Math.random() * 0.7]);
        setFallen(true);
        return wake();
      }
      // Everything walks back to its own place.
      cancelAnimationFrame(frame);
      [frame, hand, going] = [0, undefined, []];
      known.clear();
      const start = performance.now();
      const from = letters.map((letter) => ({ x: letter.x, y: letter.y, a: Math.atan2(Math.sin(letter.a), Math.cos(letter.a)) }));
      const back = (now: number) => {
        let busy = false;
        letters.forEach((letter, i) => {
          const part = Math.max(0, Math.min(1, (now - start - i * 14) / 620));
          const move = 1 - (1 - part) ** 4;
          letter.x = from[i].x + (letter.home[0] - from[i].x) * move;
          letter.y = from[i].y + (letter.home[1] - from[i].y) * move;
          letter.a = from[i].a * (1 - move);
          draw(letter);
          if (part < 1) busy = true;
        });
        if (busy) frame = requestAnimationFrame(back);
        else set();
      };
      frame = requestAnimationFrame(back);
    };

    const point = (event: PointerEvent) => {
      const box = room.getBoundingClientRect();
      return [event.clientX - box.left, event.clientY - box.top];
    };
    sheet.addEventListener(
      "pointerdown",
      (event) => {
        const letter = letters.find((one) => one.node === event.target);
        if (!letter || event.button) return;
        event.preventDefault();
        if (letter.held && letter.node.style.animation) {
          // It keeps the angle it was hanging at.
          const matrix = new DOMMatrix(getComputedStyle(letter.node).transform);
          letter.a = Math.atan2(matrix.b, matrix.a);
          letter.node.style.transformOrigin = `${letter.home[0] - parseFloat(letter.node.style.left)}px ${letter.home[1] - parseFloat(letter.node.style.top)}px`;
        }
        free(letter);
        const [x, y] = point(event);
        const [dx, dy, c, s] = [x - letter.x, y - letter.y, Math.cos(letter.a), Math.sin(letter.a)];
        hand = { letter, x, y, gx: dx * c + dy * s, gy: dy * c - dx * s, id: event.pointerId };
        sheet.setPointerCapture(event.pointerId);
        sheet.dataset.held = "";
        wake();
      },
      { signal },
    );
    sheet.addEventListener("pointermove", (event) => event.pointerId === hand?.id && ([hand.x, hand.y] = point(event)), { signal });
    for (const name of ["pointerup", "pointercancel"] as const) {
      sheet.addEventListener(
        name,
        () => {
          hand = undefined;
          delete sheet.dataset.held;
          wake();
        },
        { signal },
      );
    }
    const change = () => {
      setCalm(quiet.matches);
      set();
    };
    change();
    void document.fonts.ready.then(() => !signal.aborted && letters.every((letter) => letter.held) && set());
    quiet.addEventListener("change", change, { signal });
    const resize = new ResizeObserver(() => `${room.clientWidth} ${room.clientHeight}` !== size && set());
    resize.observe(room);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      sheet.style.setProperty("--play", seen ? "running" : "paused");
      if (seen && letters.some((letter) => !letter.held)) wake();
    });
    watch.observe(room);
    return () => {
      stop.abort();
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      words.style.opacity = "";
      sheet.replaceChildren();
    };
  }, [children, nail]);

  return (
    <div ref={root} className={cn("relative w-full overflow-hidden", className)} {...props}>
      <style href="loose-letters" precedence="default">{`@keyframes loose-letters{from{transform:rotate(-8deg)}to{transform:rotate(-18deg)}}`}</style>
      <Tag ref={text}>{children}</Tag>
      {/* The same words, letter by letter. They look exactly like the ones above, so they take over their type. */}
      <Tag aria-hidden className="pointer-events-none absolute inset-0 m-0! p-0!">
        <span ref={layer as React.Ref<HTMLSpanElement>} className="group/sheet absolute inset-0 block touch-none *:absolute *:cursor-grab *:whitespace-pre *:pointer-events-auto *:select-none *:[animation-play-state:var(--play,running)] data-held:*:cursor-grabbing" />
      </Tag>
      {!calm && (
        <button
          type="button"
          onClick={() => act.current?.(!fallen)}
          className="absolute top-4 right-4 h-10 rounded-full border bg-background/80 px-4 text-sm font-medium outline-none backdrop-blur-sm transition-colors hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {labels[fallen ? 1 : 0]}
        </button>
      )}
    </div>
  );
}
