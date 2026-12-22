"use client";

import * as React from "react";
import { RulerIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface LifeSizeMate {
  label: string;
  /** Millimetres. */
  width: number;
  height: number;
  radius?: number;
}

export interface LifeSizeProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** A picture cut tightly around the thing, best with nothing behind it. */
  src: string;
  alt: string;
  /** How big the thing really is, in millimetres. */
  width: number;
  height: number;
  /** Known things to hold beside it. The outline of each is drawn at the same scale. */
  mates?: LifeSizeMate[];
  /** What the ruler counts in to begin with. */
  unit?: "cm" | "in";
  /** The most height it may take, in pixels. */
  room?: number;
}

/** A bank card is the same size everywhere on earth (ISO/IEC 7810). That is what makes this work. */
const card = { wide: 85.6, tall: 53.98 };
const known: LifeSizeMate[] = [
  { label: "Bank card", width: 85.6, height: 54, radius: 3.2 },
  { label: "Phone", width: 147.6, height: 71.6, radius: 11 },
  { label: "Soda can", width: 66.2, height: 115.2, radius: 6 },
];

const place = () => `life-size:${screen.width}x${screen.height}`;
/** Dots of this screen in one millimetre, if someone held a card against it before. */
const measured = () => {
  try {
    return Number(localStorage.getItem(place())) || 0;
  } catch {
    return 0;
  }
};
/** Pixels in a millimetre. Without a card it goes by the kind of device: most screens of a kind are nearly alike. */
const guess = () => (!window.matchMedia("(pointer: coarse)").matches ? 4.4 : Math.min(screen.width, screen.height) < 500 ? 6.04 : 5.2);
const watch = (tell: () => void) => {
  for (const name of ["resize", "storage", "life-size"]) window.addEventListener(name, tell);
  return () => {
    for (const name of ["resize", "storage", "life-size"]) window.removeEventListener(name, tell);
  };
};
/** Zooming the page changes how many pixels a millimetre has, not how many dots. */
const read = () => (measured() ? `${measured() / window.devicePixelRatio} exact` : `${guess()} guess`);

/** How far apart the numbers of the ruler are, so they never touch. */
function marks(unit: "cm" | "in", scale: number) {
  const steps = unit === "cm" ? [[10, 1, 10], [50, 5, 10], [100, 10, 10], [500, 50, 10], [1000, 100, 10]] : [[25.4, 1, 8], [76.2, 3, 6], [304.8, 12, 12], [1524, 60, 5], [3048, 120, 10]];
  return steps.find(([long]) => long * scale >= 19) ?? steps.at(-1)!;
}
const said = (mm: number, unit: "cm" | "in") => (unit === "cm" ? (mm / 10).toFixed(1).replace(".0", "") : (mm / 25.4).toFixed(1).replace(".0", ""));

/** Shows a thing as big as it really is. Hold a bank card against the screen once, and it is exact from then on. */
export function LifeSize({ ref, src, alt, width, height, mates = known, unit = "cm", room = 560, className, ...props }: LifeSizeProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const table = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const [scale, how] = React.useSyncExternalStore(watch, read, () => "4.4 guess").split(" ");
  const [own, setOwn] = React.useState<"cm" | "in">();
  const [mate, setMate] = React.useState(-1);
  const [whole, setWhole] = React.useState(false);
  const [holding, setHolding] = React.useState<number | null>(null);
  /** The button is gone while the card is up. When it returns, so does the focus. */
  const [back, setBack] = React.useState(false);
  const [space, setSpace] = React.useState<[number, number]>([9999, 9999]);

  const real = Number(scale);
  const count = own ?? unit;
  const beside = mates[mate];
  const foot = 44;
  const widest = Math.max(width, beside?.width ?? 0);
  const fit = Math.min(real, (space[0] - 48) / widest, (space[1] - foot - 24) / Math.max(height, beside?.height ?? 0));
  const large = fit < real - 0.01;
  const mm = large && whole ? fit : real;
  const [long, one, parts] = marks(count, mm);
  const steps = Math.ceil((widest * 1.05 + 40) / long);

  React.useEffect(() => {
    const node = table.current!;
    const size = new ResizeObserver(() => setSpace([node.clientWidth, node.clientHeight]));
    size.observe(node);
    return () => size.disconnect();
  }, []);

  // The scale glides from one size to the other. The ruler goes with it, so it stays true on the way.
  const shown = React.useRef(0);
  React.useEffect(() => {
    const node = table.current!;
    const from = shown.current;
    const middle = () => node.scrollTo({ left: (node.scrollWidth - node.clientWidth) / 2, top: node.scrollHeight, behavior: "instant" });
    const put = (value: number) => {
      shown.current = value;
      node.style.setProperty("--mm", `${value}px`);
      middle();
    };
    if (!from || from === mm || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return put(mm);
    let [frame, since] = [0, 0];
    const step = (now: number) => {
      since ||= now;
      const part = Math.min(1, (now - since) / 520);
      put(from + (mm - from) * (1 - (1 - part) ** 4));
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [mm]);

  const keep = () => {
    try {
      localStorage.setItem(place(), String(holding! * window.devicePixelRatio));
    } catch {}
    window.dispatchEvent(new Event("life-size"));
    setHolding(null);
  };
  // A card lies down on a wide table, and stands up on a phone.
  const upright = space[0] < card.wide * 7.2 + 24;
  const side = upright ? card.tall : card.wide;
  const most = Math.min(9, (space[0] - 20) / side);
  const chip = "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap outline-none transition-colors hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";

  return (
    <div ref={root} className={cn("@container w-full", className)} {...props}>
      <div className="relative overflow-hidden rounded-3xl border bg-[radial-gradient(120%_90%_at_50%_100%,var(--muted),var(--card))]" style={{ height: `max(20rem, min(${room}px, 78svh, ${Math.ceil(real * height + foot + 30)}px))` }}>
        <div
          ref={table}
          role={large && !whole ? "group" : undefined}
          aria-label={large && !whole ? "Table, slide it to see the rest" : undefined}
          tabIndex={large && !whole ? 0 : undefined}
          inert={holding !== null}
          className={cn("size-full overflow-auto overscroll-x-contain rounded-3xl outline-none transition-opacity duration-300 [scrollbar-width:none] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset", holding !== null && "opacity-0")}
          style={{ "--mm": `${mm}px` } as React.CSSProperties}
        >
          <div className="flex min-h-full w-max min-w-full items-end justify-center overflow-clip px-6 pt-6" style={{ paddingBottom: foot, paddingRight: large ? `calc(var(--mm) * ${widest - width} + 1.5rem)` : undefined }}>
            <div className="relative shrink-0" style={{ width: `calc(var(--mm) * ${width})`, height: `calc(var(--mm) * ${height})` }}>
              <span aria-hidden className="absolute inset-x-[2%] -bottom-1 h-2.5 rounded-[50%] bg-black/30 blur-sm" />
              <img src={src} alt={alt} draggable={false} className="absolute inset-0 size-full max-w-none select-none" />
              {beside && (
                <span
                  key={beside.label}
                  aria-hidden
                  className="absolute bottom-0 left-0 grid place-items-start border-2 border-foreground/80 bg-background/45 p-2.5 text-sm font-medium backdrop-blur-[2px] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
                  style={{ width: `calc(var(--mm) * ${beside.width})`, height: `calc(var(--mm) * ${beside.height})`, borderRadius: `calc(var(--mm) * ${beside.radius ?? 2})` }}
                >
                  <span className="rounded-md bg-background px-1.5 py-0.5">{beside.label}</span>
                </span>
              )}
              <div aria-hidden className="absolute top-full left-0 text-[11px] leading-none text-muted-foreground tabular-nums">
                <svg viewBox={`0 0 ${steps * long} 14`} preserveAspectRatio="none" className="block h-3.5 overflow-visible" style={{ width: `calc(var(--mm) * ${steps * long})` }}>
                  <path d={Array.from({ length: steps * parts + 1 }, (_, i) => `M${((i * long) / parts).toFixed(3)} 0v${i % parts ? (parts > 4 && i % (parts / 2) === 0 ? 9 : 6) : 14}`).join("")} stroke="currentColor" vectorEffect="non-scaling-stroke" fill="none" />
                  <path d={`M0 0H${steps * long}`} stroke="currentColor" vectorEffect="non-scaling-stroke" />
                </svg>
                {Array.from({ length: steps + 1 }, (_, i) => (
                  <span key={i} className="absolute top-5 -translate-x-1/2" style={{ left: `calc(var(--mm) * ${i * long})` }}>
                    {i ? i * one : count}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
        {large && holding === null && (
          <button type="button" onClick={() => setWhole(!whole)} className={cn(chip, "absolute top-3 right-3 bg-background/85 backdrop-blur-sm")}>
            {whole ? "Real size" : "See all of it"}
          </button>
        )}
        {holding !== null && (
          <div role="group" aria-labelledby={`${id}h`} className="absolute inset-0">
            <div
              className="absolute top-2.5 left-2.5 border bg-background shadow-lg"
              style={{ width: side * holding, height: (upright ? card.wide : card.tall) * holding, borderRadius: 3.18 * holding }}
              onPointerDown={(event) => {
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                event.currentTarget.dataset.from = String(event.clientX - side * holding);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) setHolding(Math.min(most, Math.max(2.4, (event.clientX - Number(event.currentTarget.dataset.from)) / side)));
              }}
            >
              <div className="max-w-xs p-5 @md:p-7">
                <p id={`${id}h`} className="text-lg leading-snug font-semibold text-balance">
                  Hold a bank card against this one
                </p>
                <p className="mt-1.5 text-sm text-pretty text-muted-foreground">Put the top left corners together. Then drag until the right edges meet too.</p>
              </div>
              <span aria-hidden className="absolute inset-y-0 -right-3 grid w-6 cursor-ew-resize touch-none place-items-center">
                <span className="h-14 w-1.5 rounded-full bg-foreground" />
              </span>
            </div>
          </div>
        )}
      </div>

      {holding !== null ? (
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
          <label className="flex h-11 min-w-0 flex-1 basis-64 items-center gap-4 text-sm font-medium">
            Size
            <input
              autoFocus
              type="range"
              min={2.4}
              max={Math.max(most, holding)}
              step={0.01}
              value={holding}
              aria-valuetext={`${holding.toFixed(2)} pixels for a millimetre`}
              onChange={(event) => setHolding(Number(event.target.value))}
              className="h-11 min-w-0 flex-1 cursor-pointer rounded accent-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={keep} className="h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50">
              They match
            </button>
            <button type="button" onClick={() => setHolding(null)} className="h-11 rounded-full px-4 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-4">
          <p aria-live="polite" className="text-pretty text-muted-foreground">
            <span className="font-medium text-foreground">{large && whole ? "Made smaller to fit." : how === "exact" ? "This is how big it is." : "This is about how big it is."}</span>{" "}
            {said(width, count)} {count} wide and {said(height, count)} {count} tall.{large && !whole && " It does not fit on your screen, so slide it to see the rest."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-full text-sm font-medium @2xl:mr-1 @2xl:w-auto">Hold it next to</span>
            {mates.map((one, i) => (
              <button key={one.label} type="button" aria-pressed={i === mate} onClick={() => setMate(i === mate ? -1 : i)} className={chip}>
                {one.label}
              </button>
            ))}
            <span className="-ml-4 flex flex-wrap items-center gap-2 pt-2 @2xl:ml-auto @2xl:pt-0">
              <button type="button" onClick={() => setOwn(count === "cm" ? "in" : "cm")} className={cn(chip, "border-transparent hover:border-transparent hover:bg-muted")}>
                Use {count === "cm" ? "inches" : "centimetres"}
              </button>
              <button type="button" autoFocus={back} onClick={() => (setHolding(Math.min(real, most)), setBack(true))} className={cn(chip, "border-transparent bg-secondary text-secondary-foreground hover:border-transparent hover:bg-secondary/70")}>
                <RulerIcon size={18} />
                {how === "exact" ? "Check it again" : "Make it exact"}
              </button>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
