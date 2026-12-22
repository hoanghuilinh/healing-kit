"use client";

import * as React from "react";
import { EyeDropperIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ColorFieldProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  /** Hex color, such as `#2f6f5e`. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (hex: string) => void;
  /** Color that sits on or behind this one. The line in the field shows where text becomes readable on it. */
  against?: string;
  /** What `against` is called in the readout. */
  againstName?: string;
  /** Contrast to aim for. 4.5 is the rule for normal text, 3 for large text. */
  target?: number;
  /** Height of the field, in pixels. */
  height?: number;
}

type Lch = { l: number; c: number; h: number };
const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;
const clamp = (value: number, top = 1) => Math.min(top, Math.max(0, value));

/** OKLCH to linear sRGB. Values outside 0 to 1 are colors a normal screen cannot show. */
function toLinear({ l, c, h }: Lch) {
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
}
const fits = (rgb: number[]) => rgb.every((value) => value > -0.00002 && value < 1.00002);
const never = () => () => {};
const encode = (value: number) => (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055);
const light = ([r, g, b]: number[]) => 0.2126 * clamp(r) + 0.7152 * clamp(g) + 0.0722 * clamp(b);
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

function hexToLinear(hex: string) {
  const code = hex.replace("#", "");
  const full = code.length === 3 ? [...code].map((one) => one + one).join("") : code;
  return [0, 2, 4].map((at) => {
    const value = parseInt(full.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
}
function hexToLch(hex: string): Lch {
  const [r, g, b] = hexToLinear(hex);
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const [a, o] = [1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z, 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z];
  return { l: 0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z, c: Math.hypot(a, o), h: (((Math.atan2(o, a) * 180) / Math.PI) % 360 + 360) % 360 };
}
const toHex = (color: Lch) => `#${toLinear(color).map((value) => Math.round(clamp(encode(clamp(value))) * 255).toString(16).padStart(2, "0")).join("")}`;

/** The most vivid this lightness and hue can get on a normal screen. */
function edge(l: number, h: number): number {
  // Close to black the numbers are too small to compare. The shape is a cone there, so scale it down.
  if (l < 0.08) return (edge(0.08, h) * l) / 0.08;
  let [low, high] = [0, 0.4];
  for (let i = 0; i < 14; i++) {
    const middle = (low + high) / 2;
    if (fits(toLinear({ l, c: middle, h }))) low = middle;
    else high = middle;
  }
  return low;
}
function peak(h: number) {
  let most = 0;
  for (let l = 0.3; l < 1; l += 0.01) most = Math.max(most, edge(l, h));
  return most;
}

/** Color picker drawn in the shape of what a screen can show. A line marks where text on it becomes readable. */
export function ColorField({ value, defaultValue = "#2f6f5e", onValueChange, against = "#ffffff", againstName = "white", target = 4.5, height = 200, className, ...props }: ColorFieldProps) {
  const id = React.useId();
  const [color, setColor] = React.useState(() => hexToLch(value ?? defaultValue));
  const hex = toHex(color);
  const [typed, setTyped] = React.useState<string | null>(null);
  const canPick = React.useSyncExternalStore(never, () => "EyeDropper" in window, () => false);
  // Follow the value from outside, but keep the hue when it only went gray.
  const [last, setLast] = React.useState(value);
  if (value !== last) {
    setLast(value);
    if (value && HEX.test(value) && value.toLowerCase() !== hex) setColor(hexToLch(value));
  }
  const field = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const most = React.useMemo(() => peak(color.h), [color.h]);
  const back = light(hexToLinear(against));

  const set = (next: Lch) => {
    const safe = { ...next, l: clamp(next.l), c: Math.min(next.c, edge(clamp(next.l), next.h)) };
    setColor(safe);
    setTyped(null);
    onValueChange?.(toHex(safe));
  };

  // Paint every color of this hue that exists. What is left out does not exist on a normal screen.
  React.useEffect(() => {
    const paint = () => {
      const board = canvas.current!;
      const [wide, tall] = [Math.round(board.clientWidth), Math.round(board.clientHeight)];
      if (!wide) return;
      const sharp = 2;
      board.width = wide * sharp;
      board.height = tall * sharp;
      const pen = board.getContext("2d")!;
      const small = document.createElement("canvas");
      small.width = wide;
      small.height = tall;
      const image = new ImageData(wide, tall);
      // Where this hue ends, row by row. Used as a mask, so the edge stays smooth.
      const rim = Array.from({ length: tall }, (_, y) => (edge(1 - y / (tall - 1), color.h) / most) * (wide - 1));
      const line: [number, number][] = [];
      for (let x = 0; x < wide; x++) {
        let before: boolean | null = null;
        for (let y = 0; y < tall; y++) {
          const rgb = toLinear({ l: 1 - y / (tall - 1), c: (x / (wide - 1)) * most, h: color.h });
          const at = (y * wide + x) * 4;
          for (let k = 0; k < 3; k++) image.data[at + k] = encode(clamp(rgb[k])) * 255;
          image.data[at + 3] = 255;
          const enough = contrast(light(rgb), back) >= target;
          if (before !== null && before !== enough && x <= rim[y]) line.push([x, y]);
          before = enough;
        }
      }
      small.getContext("2d")!.putImageData(image, 0, 0);
      pen.imageSmoothingQuality = "high";
      pen.beginPath();
      pen.moveTo(0, 0);
      rim.forEach((x, y) => pen.lineTo((x + 1) * sharp, (y + 0.5) * sharp));
      pen.lineTo(0, board.height);
      pen.clip();
      pen.drawImage(small, 0, 0, board.width, board.height);
      pen.beginPath();
      line.forEach(([x, y], i) => (i ? pen.lineTo(x * sharp, y * sharp) : pen.moveTo(x * sharp, y * sharp)));
      pen.lineWidth = 1.5 * sharp;
      pen.setLineDash([5 * sharp, 4 * sharp]);
      pen.strokeStyle = back > 0.4 ? "#fff" : "#000";
      pen.stroke();
    };
    const resize = new ResizeObserver(paint);
    resize.observe(canvas.current!);
    return () => resize.disconnect();
  }, [color.h, most, back, target]);

  const aim = (event: React.PointerEvent) => {
    const box = field.current!.getBoundingClientRect();
    set({ ...color, l: clamp(1 - (event.clientY - box.top) / box.height), c: clamp((event.clientX - box.left) / box.width) * most });
  };
  const nudge = (event: React.KeyboardEvent) => {
    const by = event.shiftKey ? 0.1 : 0.01;
    const move: Record<string, [number, number]> = { ArrowUp: [by, 0], ArrowDown: [-by, 0], ArrowRight: [0, by], ArrowLeft: [0, -by] };
    const step = move[event.key];
    if (!step) return;
    event.preventDefault();
    set({ ...color, l: color.l + step[0], c: Math.max(0, color.c + step[1] * most) });
  };

  const ratio = contrast(light(hexToLinear(hex)), back);
  const wrong = typed !== null && !HEX.test(typed);
  const control = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <div role="group" aria-label="Color" className={cn("w-full max-w-xs rounded-2xl border bg-popover p-4 text-popover-foreground shadow-lg shadow-black/5", className)} {...props}>
      <div
        ref={field}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          aim(event);
        }}
        onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && aim(event)}
        onKeyDown={nudge}
        className="group/field relative cursor-crosshair touch-none select-none"
        style={{ height }}
      >
        <canvas ref={canvas} aria-hidden className="size-full" />
        <input type="range" aria-label="Lightness" aria-valuetext={`${Math.round(color.l * 100)}%`} min={0} max={100} value={Math.round(color.l * 100)} onChange={(event) => set({ ...color, l: +event.target.value / 100 })} className="sr-only" />
        <input type="range" aria-label="Vividness" aria-valuetext={`${Math.round((color.c / most) * 100)}%`} min={0} max={100} value={Math.round((color.c / most) * 100)} onChange={(event) => set({ ...color, c: (+event.target.value / 100) * most })} className="sr-only" />
        <span
          aria-hidden
          className="pointer-events-none absolute -mt-3 -ml-3 size-6 rounded-full border-3 border-white shadow-[0_0_0_1px_#0004,0_2px_6px_#0005] group-has-focus-visible/field:ring-3 group-has-focus-visible/field:ring-ring"
          style={{ background: hex, left: `${(color.c / most) * 100}%`, top: `${(1 - color.l) * 100}%` }}
        />
      </div>
      <input
        type="range"
        aria-label="Hue"
        min={0}
        max={359}
        value={Math.round(color.h) % 360}
        onChange={(event) => {
          const h = +event.target.value;
          // Keep the color as vivid for its hue as it was before.
          set({ l: color.l, h, c: (color.c / most) * peak(h) });
        }}
        className={cn(
          "mt-4 block h-5 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-3 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-3 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_#0004,0_2px_6px_#0005]",
          control,
        )}
        style={{ background: `linear-gradient(to right, ${Array.from({ length: 13 }, (_, i) => `oklch(0.72 0.15 ${i * 30})`).join(", ")})` }}
      />
      <div className="mt-4 flex items-center gap-2">
        <label htmlFor={`${id}hex`} className="sr-only">
          Hex
        </label>
        <input
          id={`${id}hex`}
          value={typed ?? hex}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={wrong || undefined}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const text = event.target.value.trim();
            setTyped(text);
            if (!HEX.test(text)) return;
            const next = hexToLch(text);
            setColor(next);
            onValueChange?.(toHex(next));
          }}
          onBlur={() => setTyped(null)}
          className={cn("h-11 min-w-0 flex-1 rounded-lg border bg-transparent px-3 font-mono text-base aria-invalid:border-destructive md:text-sm", control)}
        />
        {canPick && (
          <button
            type="button"
            aria-label="Pick from the screen"
            onClick={async () => {
              const Dropper = (window as unknown as { EyeDropper: new () => { open(): Promise<{ sRGBHex: string }> } }).EyeDropper;
              const picked = await new Dropper().open().catch(() => null);
              if (picked) set(hexToLch(picked.sRGBHex));
            }}
            className={cn("grid size-11 place-items-center rounded-lg border hover:bg-accent hover:text-accent-foreground", control)}
          >
            <EyeDropperIcon size={18} />
          </button>
        )}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span aria-hidden className="grid h-11 w-14 shrink-0 place-items-center rounded-lg text-lg font-semibold ring-1 ring-foreground/10 ring-inset" style={{ background: hex, color: against }}>
          Aa
        </span>
        <p className="text-sm leading-5">
          <span className="font-medium tabular-nums">{ratio.toFixed(1)} to 1</span> with {againstName}
          <span className="block text-muted-foreground">{ratio >= target ? "Easy to read" : ratio >= 3 ? "Large text only" : `Go ${back > 0.4 ? "below" : "above"} the dashed line`}</span>
        </p>
      </div>
    </div>
  );
}
