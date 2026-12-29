"use client";

import * as React from "react";
import { ArrowUpIcon, BrushIcon, EraserIcon, UndoIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface PaintRequest {
  prompt: string;
  /** Address of the picture that was painted on. */
  image: string;
  /** PNG as large as the picture. White where something should change, and see-through everywhere else. */
  mask: Blob;
}

export interface PaintAndAskProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  src: string;
  alt: string;
  /** Does the work, and returns the address of the new picture. The signal says when someone has changed their mind. */
  onAsk: (request: PaintRequest, signal: AbortSignal) => Promise<string>;
  /** Things to ask for with one press. */
  ideas?: string[];
  /** Color of the paint. */
  color?: string;
  /** Width of the brush, as a part of the width of the picture. */
  brush?: number;
  /** Tap a thing and all of it gets painted. Only for pictures from your own site, others may not be read. */
  pick?: boolean;
}

/** Points go from 0 to 1 across the picture, so a stroke fits a picture of any size. */
interface Stroke {
  points: [number, number][];
  wide: number;
  erase?: boolean;
  /** A thing that was tapped, as a sheet the shape of the picture. */
  patch?: HTMLCanvasElement;
}

const sheetOf = (width: number, height: number) => Object.assign(document.createElement("canvas"), { width, height });

/** Finds the whole thing that lies under one point. It goes out from there, the easiest way first, and stops where the rest of the picture would rush in. */
function thingAt(image: HTMLImageElement, x: number, y: number) {
  const w = 300;
  const h = Math.round((w * image.naturalHeight) / image.naturalWidth);
  const n = w * h;
  const sheet = sheetOf(w, h);
  const pen = sheet.getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0, w, h);
  const picture = pen.getImageData(0, 0, w, h);
  const { data } = picture;
  const beside = (p: number) => [p % w ? p - 1 : p, (p + 1) % w ? p + 1 : p, p < w ? p : p - w, p < n - w ? p + w : p];
  /** Lets every dot take the most of what is around it. */
  const spread = (of: Float32Array) =>
    of.map((one, p) => {
      const [left, right, up, down] = beside(p);
      return Math.max(one, of[left], of[right], of[up], of[down]);
    });

  // Every dot as light and two numbers for its color (OKLab), which is close to how eyes tell things apart.
  const [light, green, blue] = [0, 1, 2].map(() => new Float32Array(n));
  for (let p = 0; p < n; p++) {
    const [r, g, b] = [0, 1, 2].map((one) => (data[p * 4 + one] / 255) ** 2.2);
    const [l, m, s] = [0.412 * r + 0.536 * g + 0.051 * b, 0.212 * r + 0.681 * g + 0.107 * b, 0.088 * r + 0.282 * g + 0.63 * b].map(Math.cbrt);
    light[p] = 0.21 * l + 0.794 * m - 0.004 * s;
    green[p] = 1.978 * l - 2.429 * m + 0.451 * s;
    blue[p] = 0.026 * l + 0.783 * m - 0.809 * s;
  }
  // How much changes at every dot. Light and shadow lie across things, so they count for less than color.
  const step = (a: number, b: number) => Math.hypot((light[a] - light[b]) * 0.4, green[a] - green[b], blue[a] - blue[b]);
  let wall = new Float32Array(n).map((_, p) => {
    const [left, right, up, down] = beside(p);
    return Math.max(step(left, right), step(up, down));
  });
  // A wall with a small gap in it is still a wall.
  wall = spread(spread(wall));

  // Start at a calm dot next to the finger. The color of a thing stays about the same when it is divided by its light.
  let seed = Math.min(h - 1, Math.floor(y * h)) * w + Math.min(w - 1, Math.floor(x * w));
  for (let i = 0; i < 5; i++) for (const q of beside(seed)) if (wall[q] < wall[seed]) seed = q;
  const hue = (p: number, of: Float32Array) => of[p] / (light[p] + 0.12);
  const [green0, blue0] = [hue(seed, green), hue(seed, blue)];
  const strict = 0.6 / (1 + 6 * Math.hypot(green0, blue0));

  // Sort the dots by the hardest step on the way to them, in 64 levels, and count how many each level lets in.
  const levels = Array.from({ length: 64 }, (): number[] => []);
  const hard = new Uint8Array(n).fill(64);
  const size: number[] = [];
  hard[seed] = 0;
  levels[0].push(seed);
  levels.forEach((level, i) => {
    let count = size[i - 1] ?? 0;
    for (let p = level.pop(); p !== undefined; p = level.pop(), count++)
      for (const q of beside(p)) {
        if (hard[q] < 64) continue;
        const cost = Math.max(wall[q], strict * Math.hypot(hue(q, green) - green0, hue(q, blue) - blue0));
        hard[q] = Math.max(i, Math.min(63, Math.ceil(Math.log(cost / 0.004) * 13.9)));
        levels[hard[q]].push(q);
      }
    size[i] = count;
  });
  // A thing is the largest part that stays as it is for a few levels. More than half of the picture is what lies around the things.
  const last = size.findLastIndex((one, i) => one < n * 0.55 && size[i + 2] < one * 1.12);
  if (last < 0 || size[last] < 40) return null;
  const best = Math.round((last + size.findIndex((one) => one > size[last] * 0.85)) / 2);

  // A small hole in a thing is a glint, and belongs to it. A large one is something else, such as what shows through the handle of a cup.
  const seen = Uint8Array.from(hard, (one) => (one <= best ? 1 : 0));
  let inside = Float32Array.from(seen);
  for (let start = seen.indexOf(0); start >= 0; start = seen.indexOf(0, start)) {
    const hole = [start];
    seen[start] = 1;
    for (const p of hole)
      for (const q of beside(p)) {
        if (seen[q]) continue;
        seen[q] = 1;
        hole.push(q);
      }
    if (hole.length < size[best] * 0.03) for (const p of hole) inside[p] = 1;
  }
  // The wide walls ate two dots all around. Give them back, then let every dot near the edge join the side that looks more like it.
  inside = spread(spread(inside));
  for (let i = 0; i < 4; i++) {
    const was = inside.slice();
    for (let y = 5; y < h - 5; y++)
      for (let x = 5; x < w - 5; x++) {
        const p = y * w + x;
        const near = was[p - 5] + was[p + 5] + was[p - 5 * w] + was[p + 5 * w];
        if (near + was[p] < 0.1 || near + was[p] > 4.9) continue;
        let [sum, all] = [0, 0];
        for (let by = -4; by <= 4; by++)
          for (let to = -4; to <= 4; to++) {
            const q = p + by * w + to;
            const much = Math.exp(-900 * step(p, q) ** 2 - (by * by + to * to) / 12);
            all += much;
            sum += much * was[q];
          }
        inside[p] = sum / all;
      }
  }
  inside.forEach((one, p) => {
    data.fill(255, p * 4, p * 4 + 3);
    data[p * 4 + 3] = one * 255;
  });
  pen.putImageData(picture, 0, 0);

  // The edge is soft by now. Three times as large, and sharp again, it has no stairs in it.
  const large = sheetOf(w * 3, h * 3);
  const smooth = large.getContext("2d", { willReadFrequently: true })!;
  smooth.imageSmoothingQuality = "high";
  smooth.drawImage(sheet, 0, 0, w * 3, h * 3);
  const edges = smooth.getImageData(0, 0, w * 3, h * 3);
  for (let p = 3; p < edges.data.length; p += 4) edges.data[p] = (edges.data[p] - 100) * 5;
  smooth.putImageData(edges, 0, 0);
  return large;
}

/** Puts every stroke on one sheet, in white. */
function lay(sheet: HTMLCanvasElement, strokes: Stroke[]) {
  const pen = sheet.getContext("2d")!;
  const { width: w, height: h } = sheet;
  pen.clearRect(0, 0, w, h);
  pen.strokeStyle = "#fff";
  pen.lineCap = pen.lineJoin = "round";
  for (const { points, wide, erase, patch } of strokes) {
    pen.globalCompositeOperation = erase ? "destination-out" : "source-over";
    if (patch) {
      pen.drawImage(patch, 0, 0, w, h);
      continue;
    }
    pen.lineWidth = wide * w;
    pen.beginPath();
    points.forEach(([x, y]) => pen.lineTo(x * w, y * h));
    pen.lineTo(points.at(-1)![0] * w + 0.01, points.at(-1)![1] * h);
    pen.stroke();
  }
  pen.globalCompositeOperation = "source-over";
  return sheet;
}

/** The corners of everything that is painted, from 0 to 1. Nothing when it has all been rubbed out. */
function boxOf(strokes: Stroke[]) {
  const { data } = lay(sheetOf(80, 80), strokes).getContext("2d")!.getImageData(0, 0, 80, 80);
  const on = Array.from({ length: 6400 }, (_, p) => p).filter((p) => data[p * 4 + 3] > 90);
  const [xs, ys] = [on.map((p) => p % 80), on.map((p) => Math.floor(p / 80))];
  return on.length ? [Math.min(...xs) / 80, Math.min(...ys) / 80, (Math.max(...xs) + 1) / 80, (Math.max(...ys) + 1) / 80] : null;
}

/** Paint over a part of a picture, or tap a thing in it, and say what should be there. Every answer is kept, so you can go back. */
export function PaintAndAsk({ src, alt, onAsk, ideas = [], color = "#00b86b", brush = 0.09, pick = true, className, ...props }: PaintAndAskProps) {
  const [takes, setTakes] = React.useState<{ src: string; prompt: string; from?: number }[]>([{ src, prompt: "" }]);
  const [at, setAt] = React.useState(0);
  const [strokes, setStrokes] = React.useState<Stroke[]>([]);
  const [erase, setErase] = React.useState(false);
  const [wide, setWide] = React.useState(brush);
  const [prompt, setPrompt] = React.useState("");
  const [state, setState] = React.useState<"" | "working" | "failed">("");
  const [before, setBefore] = React.useState(false);
  const [spot, setSpot] = React.useState<[number, number] | null>(null);
  const image = React.useRef<HTMLImageElement>(null);
  const glass = React.useRef<HTMLCanvasElement>(null);
  const small = React.useRef<HTMLCanvasElement>(null);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const live = React.useRef<Stroke | null>(null);
  const sheets = React.useRef<{ shape?: HTMLCanvasElement; line?: HTMLCanvasElement }>({});
  const stop = React.useRef<AbortController>(null);
  const id = React.useId();
  const working = state === "working";
  const now = takes[at];
  const old = now.from === undefined ? undefined : takes[now.from];
  const painted = strokes.length > 0;

  React.useEffect(() => () => stop.current?.abort(), []);

  /** Stripes in the color of the paint, with a white line around them, so it shows on anything. */
  const show = (shift = 0) => {
    const [view, { shape, line }] = [glass.current, sheets.current];
    if (!view || !shape || !line) return;
    const { width: w, height: h } = Object.assign(view, { width: shape.width, height: shape.height });
    const pen = view.getContext("2d")!;
    const gap = w / 60;
    pen.fillStyle = pen.strokeStyle = color;
    pen.globalAlpha = 0.4;
    pen.fillRect(0, 0, w, h);
    pen.globalAlpha = 0.55;
    pen.lineWidth = gap * 0.36;
    pen.beginPath();
    for (let x = shift * gap - h - gap; x < w; x += gap) {
      pen.moveTo(x, h);
      pen.lineTo(x + h, 0);
    }
    pen.stroke();
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = "destination-in";
    pen.drawImage(shape, 0, 0);
    pen.globalCompositeOperation = "source-over";
    pen.shadowColor = "rgb(0 0 0 / 0.45)";
    pen.shadowBlur = w / 250;
    pen.drawImage(line, 0, 0);
  };
  const paint = () => {
    const picture = image.current;
    if (!picture?.naturalWidth) return;
    const w = Math.min(1100, picture.naturalWidth);
    const h = Math.round((w * picture.naturalHeight) / picture.naturalWidth);
    const shape = lay(sheetOf(w, h), live.current ? [...strokes, live.current] : strokes);
    // The line around it is the same shape pushed out to all sides, with the middle taken out again.
    const line = sheetOf(w, h);
    const pen = line.getContext("2d")!;
    for (let i = 0; i < 16; i++) pen.drawImage(shape, (Math.cos((i * Math.PI) / 8) * w) / 320, (Math.sin((i * Math.PI) / 8) * w) / 320);
    pen.globalCompositeOperation = "destination-out";
    pen.drawImage(shape, 0, 0);
    sheets.current = { shape, line };
    show();
  };
  /** Cuts out what is painted, for next to the question. */
  const cut = () => {
    const [view, picture, { shape }] = [small.current, image.current, sheets.current];
    const box = boxOf(strokes);
    if (!view || !picture || !shape || !box) return;
    const [w, h, by] = [shape.width, shape.height, picture.naturalWidth / shape.width];
    const side = Math.max((box[2] - box[0]) * w, (box[3] - box[1]) * h) * 1.1;
    const [x, y] = [((box[0] + box[2]) * w - side) / 2, ((box[1] + box[3]) * h - side) / 2];
    const pen = Object.assign(view, { width: 112, height: 112 }).getContext("2d")!;
    pen.drawImage(shape, x, y, side, side, 0, 0, 112, 112);
    pen.globalCompositeOperation = "source-in";
    pen.drawImage(picture, x * by, y * by, side * by, side * by, 0, 0, 112, 112);
  };
  const repaint = React.useEffectEvent(() => {
    paint();
    cut();
  });
  const march = React.useEffectEvent(show);
  React.useEffect(() => repaint(), [strokes, color]);
  // The stripes move for as long as somebody is working on it.
  React.useEffect(() => {
    if (!working || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = requestAnimationFrame(function tick(time) {
      march((time / 700) % 1);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [working]);

  const add = (stroke: Stroke) => {
    const all = [...strokes, stroke];
    setState("");
    // When the last bit is rubbed out there is nothing left to undo either.
    setStrokes(boxOf(all) ? all : []);
  };
  /** A short press on a thing takes all of it. A longer way is a stroke. */
  const put = (stroke: Stroke, tap: boolean) => {
    if (pick && tap) {
      try {
        const patch = thingAt(image.current!, ...stroke.points[0]);
        if (patch) return add({ ...stroke, patch });
      } catch {
        // A picture from elsewhere may be shown but not read. Then a press is a dot of paint.
      }
    }
    add(stroke);
  };
  const place = (event: React.PointerEvent): [number, number] => {
    const box = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
  };
  const finish = (event: React.PointerEvent) => {
    const stroke = live.current;
    if (!stroke) return;
    live.current = null;
    if (event.type === "pointercancel") return paint();
    const { clientWidth: w, clientHeight: h } = event.currentTarget;
    const [[x, y]] = stroke.points;
    put(stroke, stroke.points.every(([toX, toY]) => Math.hypot((toX - x) * w, (toY - y) * h) < 8));
  };
  const keys = (event: React.KeyboardEvent) => {
    const [x, y] = spot ?? [0.5, 0.5];
    const by = event.shiftKey ? 0.01 : 0.04;
    const move = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[event.key];
    if (move) setSpot([Math.max(0, Math.min(1, x + move[0])), Math.max(0, Math.min(1, y + move[1]))]);
    else if ((event.key === " " || event.key === "Enter") && !working) put({ points: [[x, y]], wide, erase }, event.key === "Enter");
    else return;
    event.preventDefault();
  };

  const ask = async (what: string) => {
    const picture = image.current;
    if (!what.trim() || !painted || working || !picture) return;
    const sheet = lay(sheetOf(picture.naturalWidth, picture.naturalHeight), strokes);
    const mine = (stop.current = new AbortController());
    setPrompt(what);
    setState("working");
    try {
      const mask = await new Promise<Blob>((done, fail) => sheet.toBlob((blob) => (blob ? done(blob) : fail()), "image/png"));
      const made = await onAsk({ prompt: what.trim(), image: now.src, mask }, mine.signal);
      // It has to be there before the old one goes.
      await Object.assign(new Image(), { src: made }).decode();
      if (mine.signal.aborted) return;
      setTakes([...takes, { src: made, prompt: what.trim(), from: at }]);
      setAt(takes.length);
      setStrokes([]);
      setErase(false);
      setPrompt("");
      setState("");
    } catch {
      if (!mine.signal.aborted) setState("failed");
    }
  };

  const tool = "grid size-10 shrink-0 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-35 aria-pressed:bg-primary aria-pressed:text-primary-foreground";
  const release = () => setBefore(false);
  return (
    <div className={cn("@container w-full", className)} {...props}>
      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_18rem] @4xl:grid-cols-[minmax(0,1fr)_20rem] @4xl:gap-6">
        <div
          role="group"
          tabIndex={0}
          aria-label={alt}
          aria-describedby={`${id}keys`}
          onKeyDown={keys}
          onFocus={(event) => event.currentTarget.matches(":focus-visible") && setSpot([0.5, 0.5])}
          onBlur={() => setSpot(null)}
          onPointerDown={(event) => {
            if (event.button || working || live.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            live.current = { points: [place(event)], wide, erase };
          }}
          onPointerMove={(event) => {
            setSpot(event.pointerType === "touch" && !live.current ? null : place(event));
            if (!live.current) return;
            live.current.points.push(place(event));
            paint();
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
          onPointerLeave={() => setSpot(null)}
          className={cn("relative touch-none self-start overflow-clip rounded-3xl bg-muted outline-none select-none focus-visible:ring-3 focus-visible:ring-ring", working ? "cursor-progress" : "cursor-none")}
        >
          {/* The one it was made from stays under it while it comes up. */}
          {old && <img src={old.src} alt="" className="absolute inset-0 size-full object-cover" />}
          <img
            key={at}
            ref={image}
            src={now.src}
            alt=""
            draggable={false}
            onLoad={() => paint()}
            className={cn("relative block w-full transition-opacity duration-700 motion-reduce:transition-none", old && "starting:opacity-0", before && "opacity-0 duration-150")}
          />
          <canvas ref={glass} aria-hidden className={cn("pointer-events-none absolute inset-0 size-full", before && "invisible")} />
          {spot && !working && (
            <span
              aria-hidden
              className="pointer-events-none absolute aspect-square -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#0006,inset_0_0_0_1px_#0006]"
              style={{ left: `${spot[0] * 100}%`, top: `${spot[1] * 100}%`, width: `${wide * 100}%`, background: erase ? "none" : `color-mix(in srgb, ${color} 30%, transparent)` }}
            />
          )}
        </div>
        <p id={`${id}keys`} hidden>
          Arrow keys move the brush. Space paints{pick && ", Enter takes the whole thing under it"}.
        </p>

        <div className="flex min-w-0 flex-col gap-3">
          <div role="toolbar" aria-label="Brush" className="flex items-center gap-1">
            <button type="button" aria-label="Paint" aria-pressed={!erase} onClick={() => setErase(false)} className={tool}>
              <BrushIcon size={18} />
            </button>
            <button type="button" aria-label="Rub out" aria-pressed={erase} disabled={!painted} onClick={() => setErase(true)} className={tool}>
              <EraserIcon size={18} />
            </button>
            <input type="range" aria-label="Width of the brush" min={0.02} max={0.3} step={0.01} value={wide} onChange={(event) => setWide(Number(event.target.value))} className="mx-2 h-10 w-20 min-w-0 cursor-pointer rounded accent-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
            <button type="button" aria-label="Undo" disabled={!painted || working} onClick={() => setStrokes(strokes.slice(0, -1))} className={tool}>
              <UndoIcon size={18} />
            </button>
            <button
              type="button"
              disabled={!old}
              onPointerDown={() => setBefore(true)}
              onPointerUp={release}
              onPointerLeave={release}
              onPointerCancel={release}
              onKeyDown={(event) => /^( |Enter)$/.test(event.key) && setBefore(true)}
              onKeyUp={release}
              onBlur={release}
              onContextMenu={(event) => event.preventDefault()}
              className={cn(tool, "ml-auto flex w-auto touch-none px-3.5 text-sm font-medium select-none")}
            >
              Before
            </button>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void ask(prompt);
            }}
            className="flex items-end gap-2 rounded-3xl border p-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30"
          >
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-muted text-muted-foreground">
              {painted ? <canvas key={strokes.length} ref={small} aria-hidden className="size-13 transition-[scale] duration-300 ease-[cubic-bezier(0.3,1.6,0.6,1)] motion-safe:starting:scale-60" /> : <BrushIcon size={20} />}
            </span>
            <textarea
              ref={field}
              rows={1}
              value={prompt}
              readOnly={working || !painted}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                event.preventDefault();
                void ask(prompt);
              }}
              aria-label="What should change"
              placeholder={painted ? "What should it be?" : pick ? "Tap a thing first" : "Paint a part first"}
              className="field-sizing-content max-h-32 min-h-14 min-w-0 flex-1 resize-none self-center bg-transparent px-1.5 py-4 text-base leading-6 outline-none placeholder:text-muted-foreground"
            />
            {working ? (
              // Two keys, or React turns one button into the other in the middle of the click, and that sends the form.
              <button
                key="stop"
                type="button"
                aria-label="Stop"
                onClick={() => {
                  stop.current?.abort();
                  setState("");
                }}
                className="mb-1.5 grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <XmarkIcon size={18} />
              </button>
            ) : (
              <button key="ask" type="submit" aria-label="Ask" disabled={!painted || !prompt.trim()} className="mb-1.5 grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-35">
                <ArrowUpIcon size={20} />
              </button>
            )}
          </form>
          {ideas.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {ideas.map((idea) => (
                <button key={idea} type="button" disabled={!painted || working} onClick={() => void ask(idea)} className="h-9 rounded-full border px-3.5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-45">
                  {idea}
                </button>
              ))}
            </div>
          )}
          <p role="status" className={cn("text-sm", state === "failed" ? "text-destructive" : "sr-only")}>
            {working ? "Working on it" : state === "failed" ? "That did not work. What you painted is still there, so you can ask again." : at > 0 && `Done: ${now.prompt}`}
          </p>
          <ul aria-label="Versions" className="-mx-1 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] @2xl:mt-3 @2xl:max-h-72 @2xl:flex-col @2xl:gap-0.5 @2xl:overflow-y-auto">
            {takes.map((take, i) => (
              <li key={i} ref={(node) => void (i === at && i && node?.scrollIntoView({ block: "nearest", inline: "nearest" }))}>
                <button
                  type="button"
                  aria-current={i === at || undefined}
                  disabled={working}
                  onClick={() => {
                    setAt(i);
                    setStrokes([]);
                  }}
                  className="group flex items-center gap-3 rounded-2xl text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 @2xl:w-full @2xl:p-1.5 @2xl:hover:bg-accent @2xl:aria-current:bg-accent"
                >
                  <img src={take.src} alt="" className="size-14 rounded-xl object-cover group-aria-current:ring-2 group-aria-current:ring-foreground group-aria-current:ring-offset-2 group-aria-current:ring-offset-background @2xl:size-12 @2xl:group-aria-current:ring-0 @2xl:group-aria-current:ring-offset-0" />
                  <span className="sr-only min-w-0 @2xl:not-sr-only @2xl:truncate @2xl:pr-2">{take.prompt || "How it began"}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
