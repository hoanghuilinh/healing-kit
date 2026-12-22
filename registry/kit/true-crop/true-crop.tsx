"use client";

import * as React from "react";
import { MinusIcon, PlusIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface TrueCropHandle {
  /** The cropped picture, `width` pixels wide. */
  crop: (width?: number, type?: string) => Promise<Blob | null>;
}

export interface TrueCropProps extends Omit<React.ComponentProps<"div">, "ref" | "onChange"> {
  ref?: React.Ref<TrueCropHandle>;
  src: string;
  /** Describes the picture. */
  alt: string;
  /** Shapes to choose from, as width divided by height. One shape hides the choice. */
  shapes?: Record<string, number>;
  /** Cuts a circle. The result stays a square, so you round it where you show it. */
  round?: boolean;
  /** How far in you can go. */
  maxZoom?: number;
  /** Runs after every change, with the crop as shares of the picture. */
  onChange?: (crop: { x: number; y: number; width: number; height: number; turn: number }) => void;
}

const SHAPES = { Square: 1, Wide: 16 / 10, Tall: 4 / 5 };
const TURN = 30;
const LEAST = -30;

/** Crop by moving the picture, not the frame. The horizon can be set straight, and no empty corner ever shows. */
export function TrueCrop({ ref, src, alt, shapes = SHAPES, round = false, maxZoom = 4, onChange, className, ...props }: TrueCropProps) {
  const names = Object.keys(shapes);
  const [shape, setShape] = React.useState(names[0]);
  const ratio = round ? 1 : shapes[shape];
  const [natural, setNatural] = React.useState<[number, number] | null>(null);
  /** x and y are the middle of the frame, from the middle of the picture, in shares of the picture's width. */
  const [view, setView] = React.useState({ x: 0, y: 0, zoom: 1, turn: 0 });
  const [busy, setBusy] = React.useState(false);
  const picture = React.useRef<HTMLImageElement>(null);
  const frame = React.useRef<HTMLDivElement>(null);
  const hands = React.useRef(new Map<number, [number, number]>());
  const rest = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  const tall = natural ? natural[1] / natural[0] : 1;
  /** Width of the frame as a share of the picture's width, when it is as large as it can be at this turn. */
  const fit = (turn: number) => {
    const a = Math.abs((turn * Math.PI) / 180);
    const [w, h] = [Math.cos(a) + Math.sin(a) / ratio, Math.sin(a) + Math.cos(a) / ratio];
    return Math.min(1 / w, tall / h);
  };
  const hold = (next: typeof view) => {
    const zoom = Math.min(maxZoom, Math.max(1, next.zoom));
    const a = Math.abs((next.turn * Math.PI) / 180);
    const wide = fit(next.turn) / zoom;
    const [roomX, roomY] = [(1 - wide * (Math.cos(a) + Math.sin(a) / ratio)) / 2, (tall - wide * (Math.sin(a) + Math.cos(a) / ratio)) / 2];
    return { turn: next.turn, zoom, x: Math.min(roomX, Math.max(-roomX, next.x)), y: Math.min(roomY, Math.max(-roomY, next.y)) };
  };
  const safe = hold(view);
  const wide = fit(safe.turn) / safe.zoom;

  const touch = () => {
    setBusy(true);
    clearTimeout(rest.current);
    rest.current = setTimeout(setBusy, 700, false);
  };
  const change = (next: Partial<typeof view>) => {
    const held = hold({ ...safe, ...next });
    setView(held);
    touch();
    const w = fit(held.turn) / held.zoom;
    onChange?.({ x: 0.5 + held.x - w / 2, y: 0.5 + held.y / tall - w / ratio / 2 / tall, width: w, height: w / ratio / tall, turn: held.turn });
  };
  /** Moves by pixels on screen. */
  const pan = (dx: number, dy: number, zoom = safe.zoom) => {
    const per = wide / frame.current!.clientWidth;
    const a = (-safe.turn * Math.PI) / 180;
    change({ zoom, x: safe.x - (dx * Math.cos(a) - dy * Math.sin(a)) * per, y: safe.y - (dx * Math.sin(a) + dy * Math.cos(a)) * per });
  };

  React.useEffect(() => () => clearTimeout(rest.current), []);
  React.useEffect(() => {
    const node = picture.current!;
    if (node.complete && node.naturalWidth) setNatural([node.naturalWidth, node.naturalHeight]);
  }, [src]);

  // The page must not scroll while the wheel zooms, and React's own wheel handler cannot stop it.
  const wheel = React.useEffectEvent((event: WheelEvent) => {
    event.preventDefault();
    change({ zoom: safe.zoom * Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.002)) });
  });
  React.useEffect(() => {
    const node = frame.current!;
    const roll = (event: WheelEvent) => {
      if (event.ctrlKey || document.activeElement === node) wheel(event);
    };
    node.addEventListener("wheel", roll, { passive: false });
    return () => node.removeEventListener("wheel", roll);
  }, []);

  React.useImperativeHandle(ref, () => ({
    crop: (width = 1200, type = "image/webp") =>
      new Promise((ready) => {
        const node = picture.current!;
        const board = document.createElement("canvas");
        [board.width, board.height] = [width, Math.round(width / ratio)];
        const pen = board.getContext("2d")!;
        const scale = width / (wide * node.naturalWidth);
        pen.translate(board.width / 2, board.height / 2);
        pen.rotate((safe.turn * Math.PI) / 180);
        pen.scale(scale, scale);
        pen.translate(-(0.5 + safe.x) * node.naturalWidth, -(0.5 * node.naturalHeight + safe.y * node.naturalWidth));
        pen.imageSmoothingQuality = "high";
        pen.drawImage(node, 0, 0);
        board.toBlob(ready, type, 0.92);
      }),
  }));

  const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  const step = cn("grid size-11 shrink-0 place-items-center rounded-full hover:bg-accent disabled:opacity-40", ring);
  return (
    <div className={cn("w-full max-w-md", className)} {...props}>
      <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl bg-[#141414]">
        <div
          ref={frame}
          tabIndex={0}
          role="application"
          aria-label={`Crop: ${alt}. Arrow keys move the picture, plus and minus zoom`}
          className="group/frame relative cursor-grab touch-none outline-none select-none active:cursor-grabbing"
          style={{ aspectRatio: ratio, width: ratio >= 1 ? "86%" : `${86 * ratio}%` }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            hands.current.set(event.pointerId, [event.clientX, event.clientY]);
          }}
          onPointerMove={(event) => {
            const old = hands.current.get(event.pointerId);
            if (!old) return;
            const others = [...hands.current].filter(([id]) => id !== event.pointerId);
            const [dx, dy] = [event.clientX - old[0], event.clientY - old[1]];
            hands.current.set(event.pointerId, [event.clientX, event.clientY]);
            if (!others.length) return pan(dx, dy);
            // Two fingers: half of each move, and the space between them zooms.
            const [x, y] = others[0][1];
            const grown = Math.hypot(event.clientX - x, event.clientY - y) / Math.max(1, Math.hypot(old[0] - x, old[1] - y));
            pan(dx / 2, dy / 2, safe.zoom * grown);
          }}
          onPointerUp={(event) => hands.current.delete(event.pointerId)}
          onPointerCancel={(event) => hands.current.delete(event.pointerId)}
          onKeyDown={(event) => {
            const far = event.shiftKey ? 40 : 10;
            const by = { ArrowLeft: [far, 0], ArrowRight: [-far, 0], ArrowUp: [0, far], ArrowDown: [0, -far] }[event.key];
            if (by) pan(by[0], by[1]);
            else if (event.key === "+" || event.key === "=") change({ zoom: safe.zoom * 1.1 });
            else if (event.key === "-") change({ zoom: safe.zoom / 1.1 });
            else return;
            event.preventDefault();
          }}
        >
          <img
            ref={picture}
            src={src}
            alt=""
            crossOrigin="anonymous"
            draggable={false}
            onLoad={(event) => setNatural([event.currentTarget.naturalWidth, event.currentTarget.naturalHeight])}
            className={cn("pointer-events-none absolute top-1/2 left-1/2 max-w-none origin-center transition-opacity duration-300", !natural && "opacity-0")}
            style={{ width: `${100 / wide}%`, transform: `translate(-50%, -50%) rotate(${safe.turn}deg) translate(${-safe.x * 100}%, ${(-safe.y / tall) * 100}%)` }}
          />
          <span aria-hidden className={cn("pointer-events-none absolute inset-0 shadow-[0_0_0_100vmax_#141414b8] ring-2 ring-white group-focus-visible/frame:ring-4", round && "rounded-full")} />
          {/* Thirds while you move, finer lines while you set it straight. */}
          <span aria-hidden className={cn("pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 overflow-hidden transition-opacity duration-200 *:border-white/45 motion-reduce:transition-none", round && "rounded-full", !busy && "opacity-0")}>
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className={cn(i % 3 < 2 && "border-r", i < 6 && "border-b")} />
            ))}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1">
        <button type="button" aria-label="Zoom out" disabled={safe.zoom <= 1} onClick={() => change({ zoom: safe.zoom / 1.25 })} className={step}>
          <MinusIcon size={18} />
        </button>
        <input
          type="range"
          aria-label="Zoom"
          min={0}
          max={100}
          step={1}
          value={(Math.log(safe.zoom) / Math.log(maxZoom)) * 100}
          aria-valuetext={`${safe.zoom.toFixed(1)} times`}
          onChange={(event) => change({ zoom: maxZoom ** (Number(event.target.value) / 100) })}
          className="h-11 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent outline-none [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-primary [&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-foreground/25 [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-foreground/25 [&::-webkit-slider-thumb]:-mt-2 [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary focus-visible:[&::-moz-range-thumb]:ring-4 focus-visible:[&::-moz-range-thumb]:ring-ring/50 focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-ring/50"
        />
        <button type="button" aria-label="Zoom in" disabled={safe.zoom >= maxZoom} onClick={() => change({ zoom: safe.zoom * 1.25 })} className={step}>
          <PlusIcon size={18} />
        </button>
      </div>

      {/* A level, like the one in a toolbox. */}
      <div className="relative mt-1 h-14 overflow-hidden rounded-xl has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
        <div aria-hidden className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_25%,black_75%,transparent)]">
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-end" style={{ marginLeft: -safe.turn * 8 }}>
            {Array.from({ length: TURN * 2 + 1 }, (_, i) => i - TURN).map((n) => (
              <span key={n} className="flex w-2 justify-center">
                <span className={cn("w-0.5 rounded-full", n % 5 ? "h-2 bg-foreground/25" : "h-3.5 bg-foreground/60", !n && "h-4 bg-foreground")} />
              </span>
            ))}
          </div>
        </div>
        <span aria-hidden className="absolute bottom-1.5 left-1/2 h-5 w-0.75 -translate-x-1/2 rounded-full bg-primary" />
        <span aria-hidden className="absolute top-1 left-1/2 -translate-x-1/2 text-sm font-medium tabular-nums">
          {safe.turn.toFixed(1)}°
        </span>
        <Level turn={safe.turn} onTurn={(turn) => change({ turn })} />
      </div>

      {!round && names.length > 1 && (
        <div role="group" aria-label="Shape" className="mt-3 flex justify-center gap-1">
          {names.map((name) => (
            <button key={name} type="button" aria-pressed={shape === name} onClick={() => setShape(name)} className={cn("flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:bg-secondary aria-pressed:text-secondary-foreground", ring)}>
              <span aria-hidden className="rounded-[2px] border-[1.5px] border-current" style={{ width: Math.min(16, 14 * shapes[name]), height: Math.min(16, 14 * shapes[name]) / shapes[name] }} />
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The invisible part of the level: a real slider that is pulled like a ruler, against the mark in the middle. */
function Level({ turn, onTurn }: { turn: number; onTurn: (turn: number) => void }) {
  const pull = React.useRef<{ x: number; from: number } | null>(null);
  const set = (value: number) => {
    const next = Math.min(TURN, Math.max(-TURN, value));
    // Straight is a little sticky.
    onTurn(Math.abs(next) < 0.4 ? 0 : Math.round(next * 10) / 10);
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Set straight"
      aria-valuemin={LEAST}
      aria-valuemax={TURN}
      aria-valuenow={turn}
      aria-valuetext={`${turn} degrees`}
      className="absolute inset-0 cursor-ew-resize touch-pan-y outline-none"
      onDoubleClick={() => onTurn(0)}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pull.current = { x: event.clientX, from: turn };
      }}
      onPointerMove={(event) => pull.current && set(pull.current.from - (event.clientX - pull.current.x) / 8)}
      onPointerUp={() => (pull.current = null)}
      onPointerCancel={() => (pull.current = null)}
      onKeyDown={(event) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
        if (by) set(turn + by * (event.shiftKey ? 5 : 0.5));
        else if (event.key === "Home") onTurn(-TURN);
        else if (event.key === "End") onTurn(TURN);
        else if (event.key === "0") onTurn(0);
        else return;
        event.preventDefault();
      }}
    />
  );
}
