"use client";

import * as React from "react";
import { RefreshClockwiseIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface FreshCatchWords {
  /** On the button that does the same as pulling. */
  button: string;
  /** In the water: far enough, letting go is all it takes now. */
  drop: string;
  /** In the water, while it looks. */
  wait: string;
  /** In the water, when there was nothing. */
  empty: string;
  /** In the water, when it went wrong. */
  snapped: string;
  /** Next to the button, and read out loud. */
  busy: string;
  found: (count: number) => string;
  none: string;
  failed: string;
}

export interface FreshCatchProps extends React.ComponentProps<"section"> {
  /** What the list is called. */
  heading: string;
  /**
   * Goes and looks. Put what is new on top of the list, and resolve: it counts the rows that came in.
   * Resolve with a number to tell it yourself. Reject when it did not work.
   */
  onRefresh: () => Promise<unknown>;
  /** How far the list comes down before letting go counts, in pixels. */
  reach?: number;
  /** The color of the water, and that of the float. */
  colors?: string[];
  words?: Partial<FreshCatchWords>;
  /** Language of the time. Leave it out to follow the browser. */
  locale?: string;
}

const WORDS: FreshCatchWords = {
  button: "Check for new ones",
  drop: "Let go",
  wait: "Waiting for a bite",
  empty: "Nothing biting",
  snapped: "The line snapped",
  busy: "Checking",
  found: (count) => `${count} new`,
  none: "Nothing new",
  failed: "Could not check",
};

/** How far the list stays down while it waits. */
const REST = 108;
/** The part of the opening that is air. The rest is water. */
const AIR = 0.44;
/** Water is a row of columns this wide, and every one pulls at its neighbors. */
const GAP = 6;
/** From the middle of the float to the tip of its stick. */
const STICK = 25;

type Outcome = "found" | "none" | "failed";
interface Scene {
  /** How far a hand must have moved to be where the list is now. */
  given: () => number;
  pull: (by: number) => void;
  /** Lets go, and says whether that was far enough. */
  release: () => boolean;
  wait: () => void;
  end: (how: Outcome) => void;
  close: () => void;
  /** New rows are on top, this tall together. They wait under the water until it closes. */
  arrive: (tall: number) => void;
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** The rows, whether they came bare or in a list. */
const rowsIn = (node: HTMLElement) => Array.from((node.children.length === 1 ? node.children[0] : node).children);
/** Whether there is a letter right under the pointer. That one is for selecting. */
function onText({ target, clientX: x, clientY: y }: PointerEvent) {
  const range = document.createRange();
  return Array.from((target as Element).childNodes).some((node) => {
    if (node.nodeType !== Node.TEXT_NODE) return false;
    range.selectNodeContents(node);
    return Array.from(range.getClientRects()).some((box) => x > box.left && x < box.right && y > box.top && y < box.bottom);
  });
}

/** A list you pull down to refresh. A float goes down on a line, and when it touches the water you can let go. */
export function FreshCatch({ heading, onRefresh, reach = 88, colors = ["#1d6478", "#e4572e"], words, locale, className, style, children, ref, ...props }: FreshCatchProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const id = React.useId();
  const say = { ...WORDS, ...words };
  const scene = React.useRef<Scene>(null);
  const [caption, setCaption] = React.useState<"drop" | "wait" | Outcome | "">("");
  const [last, setLast] = React.useState<{ how: Outcome; count: number; at: number }>();
  const [busy, setBusy] = React.useState(false);
  const work = React.useRef<{ busy: boolean; gone: boolean; fresh: number; shown?: () => void }>({ busy: false, gone: false, fresh: 0 });
  const [, show] = React.useReducer((times: number) => times + 1, 0);
  const first = React.useRef<Element>(null);
  const far = React.useEffectEvent(() => reach);

  React.useEffect(() => {
    const host = root.current!;
    const find = <T extends HTMLElement>(name: string) => host.querySelector<T>(`[data-part=${name}]`)!;
    const [pit, sheet, track, wet, note, reel] = ["pit", "sheet", "track", "wet", "note", "reel"].map((name) => find(name));
    const paper = find<HTMLCanvasElement>("water");
    const pen = paper.getContext("2d")!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    let [wide, frame, before, clock, nibble] = [0, 0, 0, 0, 1];
    let [down, speed, held, open] = [0, 0, false, false];
    let [hidden, slip, closing] = [0, 0, false];
    let [high, flow] = [new Float32Array(2), new Float32Array(2)];
    let drops: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    let ink = { water: "", deep: "", float: "", line: "", night: false };
    const float = { x: 0, y: -40, vx: 0, vy: 0, lean: 0, turn: 0, on: "line" as "line" | "water" | "hook" | "loose" };

    /** The line comes out of the button. */
    const home = () => {
      const [box, button] = [pit.getBoundingClientRect(), reel.getBoundingClientRect()];
      return button.left + button.width / 2 - box.left;
    };
    let from = home();
    const limit = () => far() * 2.4;
    const breeze = (x: number) => (calm.matches ? 0 : Math.sin(x * 0.021 + clock * 1.5) * 1.5 + Math.sin(x * 0.047 - clock * 2.1) * 0.8);
    const ripple = (x: number) => {
      const at = Math.max(0, Math.min(high.length - 1.001, x / GAP));
      const i = Math.floor(at);
      return high[i] + (high[i + 1] - high[i]) * (at - i);
    };
    const surface = (x: number) => down * AIR + ripple(x) + breeze(x);
    const poke = (x: number, power: number, around = 13) => {
      for (let i = 0; i < flow.length; i++) flow[i] += power * Math.exp(-(((i * GAP - x) / around) ** 2));
    };
    const splash = (x: number, many: number, power: number) => {
      const y = surface(x);
      for (let i = 0; i < many; i++) {
        const side = (i + 0.5) / many - 0.5;
        drops.push({ x: x + side * 14, y, vx: side * power * (0.7 + Math.random() * 0.8), vy: -power * (0.75 + Math.random() * 0.6) * (1.15 - Math.abs(side)), r: 0.9 + Math.random() * 1.5 });
      }
    };
    /** How far down puts the float in the water. While it waits, that is where it belongs. */
    const wets = () => (open ? Math.min(far(), REST) : far());
    /** Where the line holds the float: just above the edge at first, right on the water when it is far enough. */
    const hangs = () => -38 + (down / wets()) * (38 + wets() * AIR);

    const lands = () => {
      float.on = "water";
      nibble = 1.2;
      if (calm.matches) return;
      const hit = Math.min(260, 90 + Math.abs(float.vy));
      poke(float.x, hit * 1.1);
      splash(float.x, 9, hit * 0.62);
      float.vy = hit * 0.5;
    };
    const lifts = () => {
      float.on = "line";
      if (calm.matches) return;
      poke(float.x, -60);
      splash(float.x, 3, 40);
    };

    const move = (by: number) => {
      const [x, y] = [float.x, surface(float.x)];
      const slope = (surface(x + 7) - surface(x - 7)) / 14;
      if (float.on === "line") {
        float.vy += ((hangs() - float.y) * 420 - float.vy * 30) * by;
        float.turn += (-float.lean * 30 - float.turn * 1.7 - speed * 0.004) * by;
        float.y += float.vy * by;
        float.lean += float.turn * by;
        float.x += (from + Math.sin(float.lean) * Math.max(10, float.y + 40) - float.x) * Math.min(1, by * 22);
        return;
      }
      const under = float.on === "hook";
      float.vy += (y + (under ? 25 : 0) - float.y) * (under ? 210 : 150) * by;
      float.vy *= 1 - (under ? 12 : 5.5) * by;
      float.y += float.vy * by;
      // It drifts off a little, until the line holds it back.
      float.vx += ((float.on === "loose" ? 0 : from - 34 - x) * 7 - float.vx * 2.4 - slope * 70 - (float.on === "loose" ? 46 : 0)) * by;
      float.x += float.vx * by;
      const level = float.on === "loose" ? -1.32 : under ? 0.32 : slope * 1.2 + float.vx * 0.006;
      float.turn += ((level - float.lean) * 62 - float.turn * 7.5) * by;
      float.lean += float.turn * by;
      if (float.on === "water" && open && (nibble -= by) < 0) {
        float.vy += 88;
        poke(x, 62, 9);
        nibble = 1.1 + Math.random() * 1.8;
      }
    };
    const wave = (by: number) => {
      const ends = high.length - 1;
      for (let i = 0; i <= ends; i++) {
        const pull = (high[Math.max(0, i - 1)] + high[Math.min(ends, i + 1)] - 2 * high[i]) * 760;
        flow[i] += (pull - high[i] * 16 - flow[i] * 1.5) * by;
      }
      for (let i = 0; i <= ends; i++) high[i] += flow[i] * by;
      drops = drops.filter((drop) => {
        drop.vy += 880 * by;
        drop.x += drop.vx * by;
        drop.y += drop.vy * by;
        if (drop.vy < 0 || drop.y < surface(drop.x)) return true;
        poke(drop.x, 16 * drop.r, 6);
        return false;
      });
    };

    const bobber = () => {
      const { x, y, lean } = float;
      const cream = ink.night ? "#d9d0c0" : "#f8f1e4";
      pen.save();
      pen.translate(x, y);
      pen.rotate(lean);
      pen.fillStyle = `color-mix(in oklab, ${ink.float}, #000 32%)`;
      pen.beginPath();
      pen.roundRect(-1.1, -STICK, 2.2, STICK, 1.1);
      pen.roundRect(-1.1, 6, 2.2, 12, 1.1);
      pen.fill();
      const body = new Path2D("M0 -11C5.4 -11 9.4 -6.4 9.4 -0.6C9.4 5.6 4.6 10.6 0 12.4C-4.6 10.6 -9.4 5.6 -9.4 -0.6C-9.4 -6.4 -5.4 -11 0 -11Z");
      pen.fillStyle = cream;
      pen.fill(body);
      pen.save();
      pen.clip(body);
      pen.fillStyle = ink.float;
      pen.fillRect(-12, -14, 24, 13.4);
      pen.fillStyle = `color-mix(in oklab, ${ink.float}, #000 45%)`;
      pen.fillRect(-12, -1.4, 24, 1.7);
      // Round: light from the left, shade on the right.
      const round = pen.createLinearGradient(-9.4, 0, 9.4, 0);
      round.addColorStop(0, "#ffffff2e");
      round.addColorStop(0.42, "#ffffff00");
      round.addColorStop(1, "#00000047");
      pen.fillStyle = round;
      pen.fillRect(-12, -14, 24, 30);
      pen.fillStyle = ink.night ? "#ffffff4d" : "#ffffffa6";
      pen.beginPath();
      pen.ellipse(-3.8, -5.6, 1.5, 2.8, 0.45, 0, 7);
      pen.fill();
      pen.restore();
      // At night the tip glows, the way they do.
      if (ink.night) {
        const glow = pen.createRadialGradient(0, -STICK, 0, 0, -STICK, 19);
        glow.addColorStop(0, "#ffe9a88c");
        glow.addColorStop(1, "#ffe9a800");
        pen.fillStyle = glow;
        pen.fillRect(-20, -STICK - 20, 40, 40);
      }
      pen.fillStyle = ink.night ? "#fff0bd" : ink.float;
      pen.beginPath();
      pen.arc(0, -STICK, 2.5, 0, 7);
      pen.fill();
      pen.restore();
    };
    const string = () => {
      const [x, y] = [float.x + Math.sin(float.lean) * STICK, float.y - Math.cos(float.lean) * STICK];
      pen.strokeStyle = ink.line;
      pen.lineWidth = 1;
      pen.beginPath();
      pen.moveTo(from, -2);
      if (float.on === "loose") {
        const sway = calm.matches ? 0 : Math.sin(clock * 4) * 3;
        pen.bezierCurveTo(from + 1, 8, from - 9 + sway, 10, from - 5 + sway, 19);
        pen.moveTo(x, y);
        pen.quadraticCurveTo(x + 4, y - 9, x + 11, y - 3);
      } else if (float.on === "water") pen.quadraticCurveTo(from - 1, y * 0.8, x, y);
      else pen.lineTo(x, y);
      pen.stroke();
    };
    const fillWater = (color: string | CanvasGradient, top: (x: number) => number) => {
      pen.fillStyle = color;
      pen.beginPath();
      pen.moveTo(0, down + 24);
      for (let x = 0; x <= wide + GAP; x += GAP) pen.lineTo(x, top(x));
      pen.lineTo(wide, down + 24);
      pen.fill();
    };

    const draw = () => {
      sheet.style.translate = `0 ${down}px`;
      sheet.style.borderRadius = `${Math.min(18, down * 0.3)}px ${Math.min(18, down * 0.3)}px 0 0`;
      track.style.translate = `0 ${-hidden}px`;
      note.style.translate = `0 ${down}px`;
      note.style.opacity = `${Math.max(0, Math.min(1, (down - 62) / 22))}`;
      reel.style.rotate = `${down * 2.6}deg`;
      pen.clearRect(0, 0, wide, 400);
      if (down < 0.5) return;
      fillWater(`color-mix(in oklab, ${ink.water}, ${ink.night ? "#000" : "#fff"} 34%)`, (x) => down * AIR - 4 + ripple(x) * 0.45 + (calm.matches ? 0 : Math.sin(x * 0.016 - clock * 0.9 + 2) * 2.4));
      string();
      bobber();
      const depth = pen.createLinearGradient(0, down * AIR, 0, Math.max(down, 60));
      depth.addColorStop(0, `color-mix(in oklab, ${ink.water} 74%, transparent)`);
      depth.addColorStop(0.55, ink.water);
      depth.addColorStop(1, ink.deep);
      fillWater(depth, surface);
      pen.strokeStyle = ink.night ? "#ffffff38" : "#ffffff80";
      pen.lineWidth = 1.25;
      pen.beginPath();
      for (let x = 0; x <= wide + GAP; x += GAP) pen.lineTo(x, surface(x));
      pen.stroke();
      if (ink.night && float.on !== "hook") {
        // And lies on the water, broken up by it.
        for (let i = 0; i < 4; i++) {
          pen.fillStyle = `rgb(255 236 170 / ${0.34 - i * 0.075})`;
          pen.beginPath();
          pen.ellipse(float.x + Math.sin(clock * 2.4 + i * 1.9) * (1.5 + i), surface(float.x) + 5 + i * 5.5, 5 - i * 0.9, 1.1, 0, 0, 7);
          pen.fill();
        }
      }
      pen.fillStyle = `color-mix(in oklab, ${ink.water}, #fff ${ink.night ? 30 : 42}%)`;
      for (const { x, y, r } of drops) {
        pen.beginPath();
        pen.arc(x, y, r, 0, 7);
        pen.fill();
      }
    };

    const look = () => {
      const style = getComputedStyle(paper);
      const night = style.getPropertyValue("--night").trim() === "1";
      const water = style.getPropertyValue("--water");
      ink = { water, deep: `color-mix(in oklab, ${water}, #000 22%)`, float: style.getPropertyValue("--float"), line: `color-mix(in oklab, ${style.color} 62%, transparent)`, night };
    };
    const tick = (now: number) => {
      const passed = Math.min(0.3, Math.max(0.001, (now - before) / 1000));
      before = now;
      const steps = Math.ceil(passed * 120);
      for (let i = 0; i < steps; i++) {
        const by = passed / steps;
        clock += by;
        if (!held) {
          speed += (((open ? REST : 0) - down) * 190 - speed * 25) * by;
          down += speed * by;
          if (down < 0) [down, speed] = [0, 0];
        }
        if (closing && hidden) {
          slip += (-hidden * 120 - slip * 21) * by;
          hidden = Math.max(0, hidden + slip * by);
          if (hidden < 0.3) [hidden, slip] = [0, 0];
        }
        if (float.on === "line" && down >= wets() - 1 && float.y >= surface(float.x) - 3) lands();
        if (float.on === "water" && !open && down < far() - 5) lifts();
        wave(by);
        move(by);
      }
      if (held) setCaption(float.on === "water" ? "drop" : "");
      draw();
      const still = !held && !open && down < 0.4 && !hidden;
      if (still) rest();
      else frame = requestAnimationFrame(tick);
    };
    const rest = () => {
      frame = 0;
      [down, speed, closing] = [0, 0, false];
      high.fill(0);
      flow.fill(0);
      drops = [];
      Object.assign(float, { x: from, y: -40, vx: 0, vy: 0, lean: 0, turn: 0, on: "line" });
      setCaption("");
      track.style.paddingBottom = "";
      draw();
    };
    /** Without motion everything is where it ends up, and is drawn once. */
    const jump = () => {
      if (!held) down = open ? REST : 0;
      if (closing) hidden = 0;
      if (float.on === "line") float.on = down >= far() || open ? "water" : "line";
      else if (float.on === "water" && !open && down < far()) float.on = "line";
      const { on } = float;
      Object.assign(float, on === "line" ? { x: from, y: hangs(), lean: 0 } : { x: from - 34, y: down * AIR + (on === "hook" ? 25 : 0), lean: on === "loose" ? -1.32 : 0 });
      if (held) setCaption(on === "water" ? "drop" : "");
      draw();
      if (!held && !open) rest();
    };
    const run = () => {
      if (calm.matches) return jump();
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (down || frame) return;
      look();
      from = home();
      float.x = from;
      float.turn = 1.5;
    };

    scene.current = {
      given: () => (-Math.log(1 - Math.min(0.97, down / limit())) * limit()) / 0.9,
      pull: (by) => {
        wake();
        const to = limit() * (1 - Math.exp((-0.9 * Math.max(0, by)) / limit()));
        speed = Math.max(-1600, Math.min(1600, (to - down) * 60));
        [down, held] = [to, true];
        run();
      },
      release: () => {
        held = false;
        // A quick hand is done before the float has come down. How far it went is what counts.
        const enough = float.on === "water" || down >= far();
        run();
        return enough;
      },
      wait: () => {
        wake();
        [open, held, closing] = [true, false, false];
        // The end of the list can still be scrolled to in the meantime.
        track.style.paddingBottom = `${REST}px`;
        setCaption("wait");
        run();
      },
      end: (how) => {
        setCaption(how);
        float.on = how === "found" ? "hook" : how === "failed" ? "loose" : "water";
        nibble = 99;
        if (how === "found" && !calm.matches) {
          float.vy = 240;
          poke(float.x, 210);
          splash(float.x, 12, 130);
        }
        run();
      },
      close: () => {
        [open, closing] = [false, true];
        if (float.on === "water") lifts();
        const tall = hidden;
        if (tall && !calm.matches) {
          // They come out wet, and dry from the top down.
          wet.style.height = `${tall}px`;
          wet.animate([{ clipPath: "inset(0)", opacity: 1 }, { clipPath: "inset(0)", opacity: 1, offset: 0.35 }, { clipPath: "inset(100% 0 0)", opacity: 0.6 }], { duration: 1900, easing: "ease-in-out" });
        }
        run();
      },
      arrive: (tall) => {
        if (sheet.scrollTop > 4) {
          // Somebody is reading further down. What they read stays where it is.
          if (!CSS.supports("overflow-anchor", "auto")) sheet.scrollTop += tall;
          return;
        }
        if (calm.matches) return;
        hidden += tall;
        track.style.translate = `0 ${-hidden}px`;
        run();
      },
    };

    const watch = new ResizeObserver(() => {
      wide = pit.clientWidth;
      if (!wide) return;
      const sharp = Math.min(2, window.devicePixelRatio || 1);
      const tall = Math.min(400, Math.ceil(limit()) + 24);
      paper.style.height = `${tall}px`;
      [paper.width, paper.height] = [wide * sharp, tall * sharp];
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      const count = Math.ceil(wide / GAP) + 2;
      if (count !== high.length) [high, flow] = [new Float32Array(count), new Float32Array(count)];
      from = home();
      if (down) {
        look();
        draw();
      }
    });
    watch.observe(pit);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      scene.current = null;
    };
  }, []);

  // Rows that came in on top while it was looking: count them, and keep them out of sight for now.
  const list = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const rows = rowsIn(list.current!);
    const at = first.current ? rows.indexOf(first.current) : -1;
    if (at > 0 && work.current.busy) {
      work.current.fresh += at;
      scene.current?.arrive(rows[at].getBoundingClientRect().top - rows[0].getBoundingClientRect().top);
    }
    first.current = rows[0] ?? null;
    work.current.shown?.();
  });

  React.useEffect(() => {
    const state = work.current;
    state.gone = false;
    return () => {
      state.gone = true;
    };
  }, []);

  const check = async () => {
    const state = work.current;
    if (state.busy) return;
    Object.assign(state, { busy: true, fresh: 0 });
    setBusy(true);
    scene.current?.wait();
    const began = performance.now();
    let how: Outcome = "failed";
    let count = 0;
    try {
      const told = await onRefresh();
      // What came in is on the page once a render asked for after it is.
      await new Promise<void>((done) => {
        state.shown = done;
        show();
      });
      // Long enough to see that something happened.
      await pause(Math.max(0, 1100 - (performance.now() - began)));
      count = typeof told === "number" ? told : state.fresh;
      how = count > 0 ? "found" : "none";
    } catch {
      await pause(Math.max(0, 900 - (performance.now() - began)));
    }
    if (state.gone) return;
    setLast({ how, count, at: Date.now() });
    setBusy(false);
    scene.current?.end(how);
    await pause({ found: 620, none: 1300, failed: 2000 }[how]);
    state.busy = false;
    scene.current?.close();
  };

  // Pulling. A finger pulls the whole list, a mouse the parts of it that are not text.
  const ask = React.useEffectEvent(check);
  React.useEffect(() => {
    const host = root.current!;
    const sheet = host.querySelector<HTMLElement>("[data-part=sheet]")!;
    const state = work.current;
    let hand: { x: number; y: number; ours: boolean; given: number } | null = null;
    const start = (x: number, y: number) => {
      hand = state.busy || sheet.scrollTop > 0 ? null : { x, y, ours: false, given: 0 };
    };
    /** Says whether this movement is a pull. */
    const move = (x: number, y: number) => {
      if (!hand) return false;
      const [dx, dy] = [x - hand.x, y - hand.y];
      if (!hand.ours) {
        if (Math.hypot(dx, dy) < 4) return false;
        if (dy <= Math.abs(dx)) {
          hand = null;
          return false;
        }
        Object.assign(hand, { ours: true, y, given: scene.current!.given() });
      }
      const by = hand.given + y - hand.y;
      scene.current!.pull(by);
      // Back past where it began, it is a scroll again.
      sheet.scrollTop = Math.max(0, -by);
      return true;
    };
    const end = () => {
      const ours = hand?.ours;
      hand = null;
      host.style.userSelect = "";
      if (ours && scene.current!.release()) void ask();
    };

    const touchStart = (event: TouchEvent) => (event.touches.length > 1 ? end() : start(event.touches[0].clientX, event.touches[0].clientY));
    const touchMove = (event: TouchEvent) => {
      if (move(event.touches[0].clientX, event.touches[0].clientY) && event.cancelable) event.preventDefault();
    };
    const press = (event: PointerEvent) => {
      const target = event.target as Element;
      if (event.pointerType !== "mouse" || event.button || target.closest("button, input, textarea, select, [contenteditable]")) return;
      if (!target.closest("[data-part=head]") && onText(event)) return;
      host.style.userSelect = "none";
      start(event.clientX, event.clientY);
    };
    const drag = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && move(event.clientX, event.clientY) && !host.hasPointerCapture(event.pointerId)) host.setPointerCapture(event.pointerId);
    };
    const lift = (event: PointerEvent) => event.pointerType === "mouse" && end();
    // A link or a picture would rather be dragged itself.
    const grab = (event: DragEvent) => hand && event.preventDefault();
    host.addEventListener("touchstart", touchStart, { passive: true });
    host.addEventListener("touchmove", touchMove, { passive: false });
    host.addEventListener("touchend", end);
    host.addEventListener("touchcancel", end);
    host.addEventListener("pointerdown", press);
    host.addEventListener("pointermove", drag);
    host.addEventListener("pointerup", lift);
    host.addEventListener("pointercancel", lift);
    host.addEventListener("dragstart", grab);
    return () => {
      host.removeEventListener("touchstart", touchStart);
      host.removeEventListener("touchmove", touchMove);
      host.removeEventListener("touchend", end);
      host.removeEventListener("touchcancel", end);
      host.removeEventListener("pointerdown", press);
      host.removeEventListener("pointermove", drag);
      host.removeEventListener("pointerup", lift);
      host.removeEventListener("pointercancel", lift);
      host.removeEventListener("dragstart", grab);
    };
  }, []);

  const inWater = { "": "", drop: say.drop, wait: say.wait, found: last ? say.found(last.count) : "", none: say.empty, failed: say.snapped }[caption];
  const result = last && { found: say.found(last.count), none: say.none, failed: say.failed }[last.how];

  return (
    <section
      ref={root}
      aria-labelledby={`${id}name`}
      className={cn("relative isolate flex min-h-0 flex-col overflow-hidden bg-background text-foreground", className)}
      style={{ "--sea": colors[0], "--float": colors[1], ...style } as React.CSSProperties}
      {...props}
    >
      <div data-part="head" className="relative z-10 flex shrink-0 cursor-grab items-center gap-3 border-b bg-background py-1.5 pr-2 pl-5 select-none active:cursor-grabbing">
        <h2 id={`${id}name`} className="truncate text-lg font-semibold tracking-tight">
          {heading}
        </h2>
        <p role="status" className="ml-auto truncate text-sm text-muted-foreground">
          {busy ? say.busy : result && `${result}, ${new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(last.at)}`}
        </p>
        <button
          type="button"
          aria-label={say.button}
          aria-disabled={busy}
          onClick={() => {
            root.current!.querySelector("[data-part=sheet]")!.scrollTo({ top: 0, behavior: "smooth" });
            void check();
          }}
          className="grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span data-part="reel" className="grid">
            <RefreshClockwiseIcon size={20} />
          </span>
        </button>
      </div>
      <div data-part="pit" className="relative min-h-0 flex-1 overflow-hidden bg-[color-mix(in_oklab,var(--sea)_13%,var(--background))]">
        <canvas data-part="water" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 w-full [--night:0] [--water:var(--sea)] dark:[--night:1] dark:[--water:color-mix(in_oklab,var(--sea),#000_34%)]" />
        <p data-part="note" aria-hidden className="pointer-events-none absolute -top-9.5 left-5 text-sm leading-5 font-medium text-white opacity-0">
          <span key={caption} className="block motion-safe:transition-opacity motion-safe:duration-200 motion-safe:starting:opacity-0">
            {inWater}
          </span>
        </p>
        <div data-part="sheet" role="group" aria-labelledby={`${id}name`} tabIndex={0} className="relative h-full overflow-x-hidden overflow-y-auto overscroll-contain bg-background shadow-[0_-8px_24px_-10px_rgb(0_0_0/0.35)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
          <div data-part="track" className="relative">
            <div ref={list}>{children}</div>
            <div data-part="wet" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bg-[color-mix(in_oklab,var(--sea)_24%,#fff)] opacity-0 mix-blend-multiply dark:bg-[color-mix(in_oklab,var(--sea)_46%,#000)] dark:mix-blend-screen" />
          </div>
        </div>
      </div>
    </section>
  );
}
