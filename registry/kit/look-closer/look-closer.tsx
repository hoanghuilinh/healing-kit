"use client";

import * as React from "react";
import { ArrowsExpandDiagonalIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface LookSpot {
  name: string;
  /** Where it is in the picture, in percent from the left and from the top. */
  x: number;
  y: number;
  /** How close to go. 1 shows the whole picture. */
  zoom?: number;
  text?: React.ReactNode;
  /** Something short beside the name, such as a price. */
  aside?: string;
}

export interface LookCloserProps extends Omit<React.ComponentProps<"div">, "children"> {
  src: string;
  alt: string;
  width: number;
  height: number;
  spots: LookSpot[];
  heading?: string;
  /** How close to go when a spot does not say. */
  zoom?: number;
  /** The button that shows the whole picture again. */
  back?: string;
  onSpotChange?: (index: number | null) => void;
}

/** Where the camera is: the middle of what you see, from 0 to 1, and how close. */
interface View {
  x: number;
  y: number;
  close: number;
}
const whole: View = { x: 0.5, y: 0.5, close: 1 };
const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The way a camera would go: it pulls back while it travels and moves in as it arrives. After van Wijk and Nuij, "Smooth and efficient zooming and panning", 2003. */
function flight(from: View, to: View, ratio: number) {
  const [w0, w1, bend] = [1 / from.close, 1 / to.close, 1.3];
  const far = Math.hypot(to.x - from.x, (to.y - from.y) / ratio);
  let long = Math.abs(Math.log(w1 / w0)) / bend;
  let at = (part: number) => [part, w0 * (w1 / w0) ** part];
  if (far > 0.001) {
    const start = Math.asinh(-(w1 * w1 - w0 * w0 + bend ** 4 * far * far) / (2 * w0 * bend * bend * far));
    const end = Math.asinh(-(w1 * w1 - w0 * w0 - bend ** 4 * far * far) / (2 * w1 * bend * bend * far));
    long = (end - start) / bend;
    at = (part) => {
      const here = start + (end - start) * part;
      return [((w0 / (bend * bend)) * (Math.cosh(start) * Math.tanh(here) - Math.sinh(start))) / far, (w0 * Math.cosh(start)) / Math.cosh(here)];
    };
  }
  return {
    long,
    at(part: number): View {
      const [along, wide] = at(part);
      return { x: from.x + (to.x - from.x) * along, y: from.y + (to.y - from.y) * along, close: Math.max(1, 1 / wide) };
    },
  };
}

/** A picture that goes to what you point at. Pick something in the scene or in the list and the camera moves in, while the details open beside it. */
export function LookCloser({ ref, src, alt, width, height, spots, heading, zoom = 2.4, back = "See it all", onSpotChange, onKeyDown, className, ...props }: LookCloserProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const frame = React.useRef<HTMLDivElement>(null);
  const view = React.useRef(whole);
  const down = React.useRef<[number, number] | null>(null);
  const [at, setAt] = React.useState<number | null>(null);
  const [hint, setHint] = React.useState<number | null>(null);
  const id = React.useId();
  const ratio = width / height;

  const spot = at === null ? undefined : spots[at];
  const close = spot ? (spot.zoom ?? zoom) : 1;
  const [x, y] = spot ? [spot.x / 100, spot.y / 100] : [0.5, 0.5];

  React.useEffect(() => {
    const style = frame.current!.style;
    // The frame never shows past the edge of the picture.
    const hold = (value: number, near: number) => within(value, 0.5 / near, 1 - 0.5 / near);
    const put = (next: View) => {
      view.current = next;
      style.setProperty("--x", hold(next.x, next.close).toFixed(5));
      style.setProperty("--y", hold(next.y, next.close).toFixed(5));
      style.setProperty("--close", next.close.toFixed(5));
    };
    const [from, to] = [view.current, { x: hold(x, close), y: hold(y, close), close }];
    if (from.x === to.x && from.y === to.y && from.close === to.close) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return put(to);
    const way = flight(from, to, ratio);
    const time = within(way.long * 700, 450, 1300);
    const start = performance.now();
    let id = requestAnimationFrame(function step(now) {
      const part = within((now - start) / time, 0, 1);
      const eased = part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2;
      put(part === 1 ? to : way.at(eased));
      if (part < 1) id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [x, y, close, ratio]);

  const go = (next: number | null) => {
    setAt(next);
    onSpotChange?.(next);
  };
  /** A press on the picture means the thing under it, not only its dot. */
  const press = (event: React.PointerEvent) => {
    const start = down.current;
    down.current = null;
    if (!start || (event.target as Element).closest("button")) return;
    const [dx, dy] = [event.clientX - start[0], event.clientY - start[1]];
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) return go(at === null ? 0 : within(at - Math.sign(dx), 0, spots.length - 1));
    if (Math.hypot(dx, dy) > 10) return;
    if (at !== null) return go(null);
    const box = frame.current!.getBoundingClientRect();
    const [px, py] = [((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100];
    const away = spots.map((one) => Math.hypot(one.x - px, (one.y - py) / ratio));
    const nearest = away.indexOf(Math.min(...away));
    if (away[nearest] < 18) go(nearest);
  };

  return (
    <div
      ref={root}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key === "Escape" && at !== null) go(null);
      }}
      className={cn("@container w-full", className)}
      {...props}
    >
      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1.85fr)_minmax(16rem,1fr)] @3xl:items-center @3xl:gap-8">
        <div
          ref={frame}
          onPointerDown={(event) => (down.current = [event.clientX, event.clientY])}
          onPointerUp={press}
          onPointerCancel={() => (down.current = null)}
          style={{ aspectRatio: `${width} / ${height}`, "--x": 0.5, "--y": 0.5, "--close": 1 } as React.CSSProperties}
          className={cn("relative [container-type:size] touch-pan-y overflow-clip rounded-3xl bg-muted select-none", at === null ? "cursor-zoom-in" : "cursor-zoom-out")}
        >
          <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            draggable={false}
            className="size-full origin-top-left object-cover will-change-transform [transform:translate(calc((0.5-var(--x)*var(--close))*100%),calc((0.5-var(--y)*var(--close))*100%))_scale(var(--close))]"
          />
          {/* The dots are a shortcut for the pointer. The list says the same things to everybody. */}
          <div aria-hidden>
            {spots.map((one, i) => (
              <button
                key={one.name}
                type="button"
                tabIndex={-1}
                onClick={() => go(i)}
                onPointerEnter={() => setHint(i)}
                onPointerLeave={() => setHint(null)}
                style={{ "--at-x": one.x / 100, "--at-y": one.y / 100 } as React.CSSProperties}
                className={cn(
                  "absolute -top-5.5 -left-5.5 grid size-11 cursor-pointer place-items-center transition-opacity duration-300 [transform:translate(calc(((var(--at-x)-var(--x))*var(--close)+0.5)*100cqw),calc(((var(--at-y)-var(--y))*var(--close)+0.5)*100cqh))]",
                  at === i && "pointer-events-none opacity-0",
                )}
              >
                <span style={{ animationDelay: `${600 + i * 180}ms` }} className="col-start-1 row-start-1 size-5 rounded-full bg-white/70 [animation-iteration-count:3] motion-safe:animate-ping" />
                <span className={cn("col-start-1 row-start-1 grid size-5 place-items-center rounded-full bg-white shadow-[0_1px_6px_rgb(0_0_0/0.35)] transition-transform duration-200", hint === i && "scale-140")}>
                  <span className="size-2 rounded-full bg-neutral-900" />
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            inert={at === null}
            onClick={() => go(null)}
            className={cn("absolute bottom-3 left-3 flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-neutral-900 shadow-lg outline-none transition-[opacity,translate] duration-300 focus-visible:ring-3 focus-visible:ring-black/60 motion-reduce:transition-none", at === null && "translate-y-2 opacity-0")}
          >
            <ArrowsExpandDiagonalIcon size={18} />
            {back}
          </button>
        </div>

        <div>
          {heading && <h2 className="mb-3 text-2xl font-semibold tracking-tight text-balance">{heading}</h2>}
          <ul className="-mx-2">
            {spots.map((one, i) => {
              const open = at === i;
              // A round piece of the same picture, cut out where the spot is.
              const [wide, tall] = [(one.zoom ?? zoom) * 1.6, ((one.zoom ?? zoom) * 1.6) / ratio];
              return (
                <li key={one.name}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={one.text ? `${id}-${i}` : undefined}
                    onClick={() => go(open ? null : i)}
                    onPointerEnter={() => setHint(i)}
                    onPointerLeave={() => setHint(null)}
                    className={cn("flex min-h-15 w-full items-center gap-3.5 rounded-2xl p-2 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50", hint === i && "bg-accent")}
                  >
                    <span
                      aria-hidden
                      style={{ backgroundImage: `url("${src}")`, backgroundSize: `${wide * 100}% ${tall * 100}%`, backgroundPosition: `${within((one.x / 100 - 0.5 / wide) / (1 - 1 / wide), 0, 1) * 100}% ${within((one.y / 100 - 0.5 / tall) / (1 - 1 / tall), 0, 1) * 100}%` }}
                      className={cn("size-11 shrink-0 rounded-full bg-muted ring-offset-2 ring-offset-background transition-shadow duration-300", open && "ring-2 ring-foreground")}
                    />
                    <span className="min-w-0 flex-1 font-medium">{one.name}</span>
                    {one.aside && <span className="shrink-0 pr-1 text-sm text-muted-foreground">{one.aside}</span>}
                  </button>
                  {one.text && (
                    <div id={`${id}-${i}`} inert={!open} className={cn("grid transition-[grid-template-rows,opacity] duration-400 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                      <div className="overflow-hidden">
                        <div className="pr-2 pb-4 pl-16.5 text-sm leading-relaxed text-pretty text-muted-foreground">{one.text}</div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
