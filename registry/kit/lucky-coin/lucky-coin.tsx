"use client";

import * as React from "react";
import { CloverIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface LuckyCoinProps extends React.ComponentProps<"div"> {
  /** What is printed on the foil. */
  label?: string;
  /** Color of the foil. */
  color?: string;
  /** Width of the coin, in pixels. */
  coin?: number;
  /** How much has to be scratched off before the rest comes off on its own, from 0 to 1. */
  enough?: number;
  /** Starts without the foil. For someone who comes back to a card they have opened. */
  revealed?: boolean;
  onReveal?: () => void;
}

const sheetOf = (width: number, height: number) => {
  const sheet = Object.assign(document.createElement("canvas"), { width, height });
  return [sheet, sheet.getContext("2d")!] as const;
};

/** Foil the way it comes from the printer: brushed metal, fine waves pressed into it, and a line of words. */
function print(w: number, h: number, scale: number, color: string, label: string, font: string) {
  const [sheet, pen] = sheetOf(Math.round(w * scale), Math.round(h * scale));
  pen.scale(scale, scale);
  pen.fillStyle = color;
  pen.fillRect(0, 0, w, h);
  const metal = pen.createLinearGradient(0, 0, w, h);
  [0.34, 0, 0.26, -0.1, 0.18, -0.16].forEach((light, i, all) => metal.addColorStop(i / (all.length - 1), light < 0 ? `rgb(0 0 0 / ${-light})` : `rgb(255 255 255 / ${light})`));
  pen.fillStyle = metal;
  pen.fillRect(0, 0, w, h);
  // Every wave is drawn twice, dark and then light just under it. That makes it look pressed in.
  for (const [down, ink] of [[0, "rgb(0 0 0 / 0.13)"], [0.8, "rgb(255 255 255 / 0.4)"]] as const) {
    pen.strokeStyle = ink;
    pen.lineWidth = 0.8;
    for (let y = -14, row = 0; y < h + 14; y += 7, row++) {
      pen.beginPath();
      for (let x = 0; x <= w; x += 4) pen.lineTo(x, y + down + Math.sin(x / 26 + row * 0.42) * 5 + Math.sin(x / 71 - row * 0.2) * 5);
      pen.stroke();
    }
  }
  pen.font = `600 ${Math.min(22, w / 13)}px ${font}`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  const wide = pen.measureText(label).width + 36;
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect((w - wide) / 2, h / 2 - 21, wide, 42, 21);
  pen.fill();
  pen.fillStyle = "rgb(255 255 255 / 0.2)";
  pen.fill();
  pen.fillStyle = "rgb(255 255 255 / 0.55)";
  pen.fillText(label, w / 2, h / 2 + 2);
  pen.fillStyle = "rgb(0 0 0 / 0.72)";
  pen.fillText(label, w / 2, h / 2 + 1);
  return sheet;
}

/** Foil over whatever you put in it, and a coin to scratch it off with. Press the coin and it does the work itself. */
export function LuckyCoin({ children, label = "Scratch here", color = "#b9bdc5", coin = 60, enough = 0.4, revealed = false, onReveal, className, ...props }: LuckyCoinProps) {
  const [open, setOpen] = React.useState(revealed);
  const [gone, setGone] = React.useState(revealed);
  const view = React.useRef<HTMLCanvasElement>(null);
  const disc = React.useRef<HTMLButtonElement>(null);
  const prize = React.useRef<HTMLDivElement>(null);
  const alone = React.useRef<() => void>(undefined);

  const reveal = React.useEffectEvent(() => {
    // Whoever pressed the coin is taken along to what was under the foil, because the coin goes away.
    const held = document.activeElement === disc.current;
    setOpen(true);
    onReveal?.();
    if (held) requestAnimationFrame(() => prize.current?.focus({ preventScroll: true }));
  });

  React.useEffect(() => {
    if (gone) return;
    const [glass, piece] = [view.current!, disc.current!];
    const panel = glass.parentElement!;
    const pen = glass.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scale = Math.min(2, window.devicePixelRatio);
    let [w, h] = [0, 0];
    let foil: HTMLCanvasElement;
    let [cut, cutPen] = sheetOf(1, 1);
    let [dust, dustPen] = sheetOf(1, 1);
    let heap: number[] = [];
    let crumbs: { x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; light: number }[] = [];
    let frame = 0;
    let seen = true;
    /** Where the coin is, where it wants to be, and which way up. */
    const place = { x: 0, y: 0, toX: 0, toY: 0, turn: -18, held: false };
    let pressed: { x: number; y: number; way: number } | null = null;
    let since = 0;
    let clearing = 0;
    let path: { start: number } | null = null;

    const rest = () => Object.assign(place, { toX: w - coin / 2 - 14, toY: h - coin / 2 - 14, held: false });
    const lay = () => {
      if (panel.clientWidth === w && panel.clientHeight === h) return;
      [w, h] = [panel.clientWidth, panel.clientHeight];
      if (!w || !h) return;
      Object.assign(glass, { width: Math.round(w * scale), height: Math.round(h * scale) });
      foil = print(w, h, scale, color, label, getComputedStyle(panel).fontFamily);
      // What was scratched stays scratched when the card changes its size.
      const old = cut;
      [cut, cutPen] = sheetOf(glass.width, glass.height);
      cutPen.drawImage(old, 0, 0, glass.width, glass.height);
      cutPen.scale(scale, scale);
      cutPen.lineCap = "round";
      [dust, dustPen] = sheetOf(glass.width, glass.height);
      dustPen.scale(scale, scale);
      heap = Array.from({ length: Math.ceil(w / 5) }, () => 0);
      if (!place.held) Object.assign(rest(), { x: place.toX, y: place.toY });
      draw();
    };

    const flake = (to: CanvasRenderingContext2D, { x, y, turn, size, light }: (typeof crumbs)[number]) => {
      to.save();
      to.translate(x, y);
      to.rotate(turn);
      to.fillStyle = color;
      to.fillRect(-size, -size / 3, size * 2, size / 1.5);
      to.fillStyle = light < 0 ? `rgb(0 0 0 / ${-light})` : `rgb(255 255 255 / ${light})`;
      to.fillRect(-size, -size / 3, size * 2, size / 1.5);
      to.restore();
    };
    const draw = () => {
      piece.style.translate = `${place.x - coin / 2}px ${place.y - coin / 2}px`;
      piece.style.rotate = `${place.turn}deg`;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalCompositeOperation = "source-over";
      pen.clearRect(0, 0, glass.width, glass.height);
      pen.drawImage(foil, 0, 0);
      // The light on the foil moves along with the coin.
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      const x = w * 1.1 - place.x * 1.2;
      const shine = pen.createLinearGradient(x - w * 0.22, 0, x + w * 0.22, h * 0.4);
      [0, 0.5, 0].forEach((light, i) => shine.addColorStop(i / 2, `rgb(255 255 255 / ${light})`));
      pen.fillStyle = shine;
      pen.fillRect(0, 0, w, h);
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalCompositeOperation = "destination-out";
      pen.drawImage(cut, 0, 0);
      pen.globalCompositeOperation = "source-over";
      pen.globalAlpha = clearing ? Math.max(0, 1 - (performance.now() - clearing) / 500) : 1;
      pen.drawImage(dust, 0, 0);
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      for (const crumb of crumbs) flake(pen, crumb);
      pen.globalAlpha = 1;
    };

    const share = () => {
      const [, small] = sheetOf(40, 40);
      small.drawImage(cut, 0, 0, 40, 40);
      const { data } = small.getImageData(0, 0, 40, 40);
      let off = 0;
      for (let p = 3; p < data.length; p += 4) off += data[p] / 255;
      return off / 1600;
    };
    /** The edge of a coin is not smooth. It takes foil off in many thin lines and leaves some in between. */
    const scratch = (x: number, y: number) => {
      if (!pressed) return;
      const [dx, dy] = [x - pressed.x, y - pressed.y];
      const long = Math.hypot(dx, dy);
      if (long < 2) return;
      const wide = coin * 0.55;
      const [sideX, sideY] = [-dy / long, dx / long];
      cutPen.strokeStyle = "#000";
      for (let i = 0; i < 11; i++) {
        const off = (i / 10 - 0.5) * wide;
        // Whether a tooth touches changes slowly along the way, so the lines it leaves are long.
        const bite = Math.sin(pressed.way * 0.045 + i * 2.3) + Math.sin(pressed.way * 0.11 + i * 5.1) * 0.6 + 1.25 - Math.abs(i - 5) * 0.16;
        if (bite < 0) continue;
        cutPen.lineWidth = (wide / 10) * Math.min(1.7, 0.7 + bite * 0.7);
        cutPen.beginPath();
        cutPen.moveTo(pressed.x + sideX * off, pressed.y + sideY * off);
        cutPen.lineTo(x + sideX * off, y + sideY * off);
        cutPen.stroke();
      }
      const before = Math.floor(pressed.way / 9);
      pressed = { x, y, way: pressed.way + long };
      since += long;
      if (!still)
        for (let i = before; i < Math.floor(pressed.way / 9) && crumbs.length < 160; i++) {
          const off = (Math.random() - 0.5) * wide;
          crumbs.push({ x: x + sideX * off, y: y + sideY * off, vx: (dx / long) * (0.4 + Math.random() * 1.6) + (Math.random() - 0.5), vy: (dy / long) * 0.8 - Math.random() * 1.8, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 0.4, size: 1.2 + Math.random() * 2.2, light: Math.random() * 0.8 - 0.3 });
        }
      if (since > 60 && !clearing) {
        since = 0;
        if (share() > enough) clear();
      }
    };
    const clear = () => {
      clearing = performance.now();
      path = null;
      reveal();
      if (still) setGone(true);
    };

    const tick = (time: number) => {
      frame = 0;
      if (path) {
        // On its own the coin goes back and forth, from the top to the bottom.
        const t = Math.min(1, (time - path.start) / (900 + h * 6));
        const rows = Math.max(3, Math.round(h / (coin * 0.42)));
        const along = t * rows;
        const back = Math.floor(along) % 2;
        const over = along % 1;
        const x = w * (0.04 + 0.92 * (back ? 1 - over : over));
        const y = h * (0.06 + 0.9 * t);
        if (!pressed) pressed = { x, y, way: 0 };
        scratch(x, y);
        Object.assign(place, { x: x + coin * 0.3, y: y - coin * 0.3, toX: x + coin * 0.3, toY: y - coin * 0.3 });
        place.turn += back ? -5 : 5;
        if (t === 1 && !clearing) clear();
      } else {
        const near = place.held ? 0.55 : 0.16;
        const [dx, dy] = [(place.toX - place.x) * near, (place.toY - place.y) * near];
        place.x += dx;
        place.y += dy;
        place.turn += dx * 1.6 + (place.held ? 0 : (-18 - place.turn) * 0.1);
      }
      for (const crumb of crumbs) {
        crumb.vy += 0.22;
        crumb.x += crumb.vx;
        crumb.y += crumb.vy;
        crumb.vx *= 0.985;
        crumb.turn += crumb.spin;
      }
      crumbs = crumbs.filter((crumb) => {
        const at = Math.floor(crumb.x / 5);
        if (crumb.y < h - (heap[at] ?? 0) - 1) return crumb.x > -6 && crumb.x < w + 6;
        // It lands on the ones that are there already.
        if (at in heap && heap[at] < 12) {
          flake(dustPen, { ...crumb, y: h - heap[at] - 1, turn: crumb.turn * 0.15 });
          heap[at] += crumb.size * 0.35;
        }
        return false;
      });
      if (clearing) {
        const t = (time - clearing) / 520;
        cutPen.fillStyle = "#000";
        for (let i = 0; i < 10 + (w * h) / 1500; i++) {
          const [x, y] = [Math.random() * w, Math.random() * h];
          cutPen.beginPath();
          cutPen.arc(x, y, 3 + t * 16 * Math.random(), 0, 7);
          cutPen.fill();
          if (i < 2 && crumbs.length < 160) crumbs.push({ x, y, vx: Math.random() - 0.5, vy: -Math.random() * 2, turn: 0, spin: 0.2, size: 1 + Math.random() * 2.4, light: Math.random() * 0.8 - 0.3 });
        }
        if (t >= 1) return setGone(true);
      }
      draw();
      if (seen && (path || clearing || crumbs.length || Math.hypot(place.toX - place.x, place.toY - place.y) > 0.3)) wake();
    };
    const wake = () => {
      if (still) {
        if (!clearing) Object.assign(place, { x: place.toX, y: place.toY });
        draw();
      } else frame ||= requestAnimationFrame(tick);
    };

    const spot = (event: PointerEvent) => {
      const box = panel.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const move = (event: PointerEvent) => {
      if (path || clearing) return;
      // Fast moves come in as several points at once.
      if (pressed) for (const one of event.getCoalescedEvents?.() ?? [event]) scratch(spot(one).x, spot(one).y);
      const { x, y } = spot(event);
      // The coin is held by the top right, so you see what its edge does.
      Object.assign(place, { toX: x + coin * 0.3, toY: y - coin * 0.3, held: true });
      wake();
    };
    const down = (event: PointerEvent) => {
      if (event.button || path || clearing) return;
      glass.setPointerCapture(event.pointerId);
      const { x, y } = spot(event);
      pressed = { x: x - 1.5, y: y - 1.5, way: Math.random() * 200 };
      scratch(x + 1, y + 1);
      move(event);
    };
    const up = () => {
      if (path) return;
      pressed = null;
      if (!clearing && share() > enough) clear();
      wake();
    };
    const leave = () => {
      if (pressed || path) return;
      rest();
      wake();
    };
    alone.current = () => {
      if (path || clearing) return;
      if (still) return clear();
      pressed = null;
      path = { start: performance.now() };
      wake();
    };

    const watch = new ResizeObserver(lay);
    watch.observe(panel);
    const eye = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) wake();
    });
    eye.observe(panel);
    void document.fonts?.ready.then(() => {
      w = 0;
      lay();
    });
    const off = new AbortController();
    const how = { signal: off.signal };
    glass.addEventListener("pointerdown", down, how);
    glass.addEventListener("pointermove", move, how);
    glass.addEventListener("pointerup", up, how);
    glass.addEventListener("pointercancel", up, how);
    glass.addEventListener("pointerleave", leave, how);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      eye.disconnect();
      off.abort();
    };
  }, [gone, color, label, coin, enough]);

  return (
    <div data-open={open || undefined} className={cn("relative isolate overflow-clip rounded-2xl", className)} {...props}>
      <div ref={prize} inert={!open} tabIndex={-1} className="h-full outline-none">
        {children}
      </div>
      {!gone && (
        <>
          {/* The shadow follows the torn edge, which gives the foil a thickness. */}
          <canvas ref={view} aria-hidden className="absolute inset-0 size-full cursor-none touch-none drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)] select-none" />
          <button
            ref={disc}
            type="button"
            aria-label="Scratch it off"
            aria-hidden={open || undefined}
            onClick={() => alone.current?.()}
            className={cn(
              "group absolute top-0 left-0 grid place-items-center rounded-full shadow-[0_2px_3px_rgb(0_0_0/0.35),0_8px_14px_rgb(0_0_0/0.25)] outline-none transition-opacity duration-300 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2",
              open && "opacity-0",
            )}
            style={{ width: coin, height: coin, background: "conic-gradient(from 20deg, #fff3c4, #d9a53a, #f7dc8c, #b27a1e, #fff0b8, #c8922c, #f3d27a, #a86f18, #fff3c4)" }}
          >
            <span className="absolute inset-[9%] rounded-full shadow-[inset_0_1px_2px_rgb(90_50_0/0.75),0_1px_0_rgb(255_255_255/0.7)]" style={{ background: "linear-gradient(135deg, #f8dd8e, #cf9a35 55%, #e9c063)" }} />
            <CloverIcon className="relative size-[52%] text-[#9a6413] drop-shadow-[0_1px_0_rgb(255_244_200/0.9)]" />
          </button>
        </>
      )}
      <span role="status" className="sr-only">
        {open && !revealed && "The foil is off"}
      </span>
    </div>
  );
}
