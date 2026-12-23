"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface KeepTheReceiptProps extends Omit<React.ComponentProps<"section">, "children"> {
  shop: string;
  /** Small lines under the name: the address, the date. */
  details?: string[];
  /** `price` is for one. */
  items: { name: string; price: number; count?: number }[];
  /** Tax, a tip, a discount: whatever is added or taken off. */
  extras?: { label: string; amount: number }[];
  currency?: string;
  locale?: string;
  /** The order number, which is also the bar code. Letters, digits and dashes. */
  number: string;
  footer?: React.ReactNode;
  /** How fast it prints. 2 is twice as fast. */
  speed?: number;
  tearLabel?: string;
  againLabel?: string;
  /** Somebody took it: a good time to save or send the real one. */
  onTear?: () => void;
}

const SIGNS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*";
const SHAPES = "034121061160031130070025124064109049148019118058" + "00d10c04c01c103043142013112052007106046016" + "1810c11c00911900d00851840c40a80a208a02a094";

/** Code 39, which every till can read: nine bars and gaps for a sign, three of them wide. */
function bars(text: string) {
  let [x, path] = [0, ""];
  for (const sign of `*${text.toUpperCase()}*`) {
    const at = SIGNS.indexOf(sign);
    if (at < 0) continue;
    const shape = parseInt(SHAPES.slice(at * 3, at * 3 + 3), 16);
    for (let bit = 8; bit >= 0; bit--) {
      const wide = (shape >> bit) & 1 ? 3 : 1;
      if (bit % 2 === 0) path += `M${x} 0h${wide}v1h-${wide}z`;
      x += wide;
    }
    x++;
  }
  return { path, width: x - 1 };
}

/** The loose end of the paper, in strips that each bend a little further than the one below. */
function Curl({ left }: { left: number }) {
  return (
    <span
      className={cn("absolute inset-x-0 bottom-[calc(100%-0.5px)] block h-2 origin-bottom bg-(--paper) [transform:rotateX(var(--curl,9deg))] transform-3d", !left && "[mask:conic-gradient(from_135deg_at_top,#0000,#000_1deg_89deg,#0000_90deg)_50%/8px_100%]")}
      style={{ backgroundImage: `linear-gradient(rgb(0 0 0 / ${(8 - left) * 0.028}), rgb(0 0 0 / ${(7 - left) * 0.028}))` }}
    >
      {left > 0 && <Curl left={left - 1} />}
    </span>
  );
}

/** A receipt that comes out of the slot line by line, and tears off when you pull it. */
export function KeepTheReceipt({ shop, details = [], items, extras = [], currency = "USD", locale = "en-US", number, footer, speed = 1, tearLabel = "Tear it off", againLabel = "Print it again", onTear, className, ...props }: KeepTheReceiptProps) {
  const sheet = React.useRef<HTMLDivElement>(null);
  const [run, setRun] = React.useState(0);
  const [state, setState] = React.useState<"waiting" | "printing" | "done" | "torn">("waiting");
  const grip = React.useRef<{ x: number; y: number }>(null);

  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  // Money is counted in whole cents, so the total is never a cent off.
  const unit = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2);
  const whole = (amount: number) => Math.round(amount * unit);
  const total = [...items.map((one) => whole(one.price) * (one.count ?? 1)), ...extras.map((one) => whole(one.amount))].reduce((sum, one) => sum + one, 0);
  const code = bars(number);

  React.useEffect(() => {
    const paper = sheet.current!;
    const set = (inside: number, curl: number) => {
      paper.style.setProperty("--in", `${inside}px`);
      paper.style.setProperty("--curl", `${curl}deg`);
    };
    let frame = 0;
    const start = () => {
      const tall = paper.offsetHeight;
      // The last bit stays in the slot, or there would be nothing to tear.
      const rest = 10;
      const lines = [...paper.querySelectorAll<HTMLElement>("[data-line]")];
      const ends = [...lines.map((line) => line.offsetTop + line.offsetHeight), tall - rest];
      let [out, at, wait, curl, swing, last] = [0, 0, 350, 9, 0, performance.now()];
      setState("printing");
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        set(rest, 9);
        return setState("done");
      }
      const move = (passed: number) => {
        wait -= passed;
        if (wait <= 0 && at < ends.length) {
          out = Math.min(ends[at], out + passed * 0.36 * speed);
          if (out === ends[at]) {
            // The till thinks for a moment before the total.
            wait = (lines[++at]?.dataset.line === "slow" ? 420 : 60) / speed;
            swing -= 0.34;
            if (at === ends.length) setState("done");
          }
        }
        // Every jolt runs up to the loose end, which is a spring.
        swing += ((9 - curl) * 0.012 - swing * 0.09) * (passed / 16);
        curl += swing * (passed / 16) * 4;
      };
      const tick = (now: number) => {
        // A slow machine sees fewer pictures of it, not a slower printer.
        for (let left = Math.min(now - last, 400); left > 0; left -= 16) move(Math.min(left, 16));
        last = now;
        set(tall - out, curl);
        if (at < ends.length || Math.abs(swing) > 0.002) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      start();
    });
    seen.observe(paper.parentElement!);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [run, speed]);

  const tear = (lean = 1) => {
    sheet.current!.style.setProperty("--lean", `${Math.max(-1, Math.min(1, lean)) * 2.2}deg`);
    sheet.current!.style.setProperty("--pull", "0px");
    grip.current = null;
    navigator.vibrate?.(14);
    setState("torn");
    onTear?.();
  };
  const again = async () => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) await sheet.current?.animate([{}, { opacity: 0, translate: "0 -4rem" }], { duration: 220, easing: "ease-in", fill: "forwards" }).finished;
    setState("waiting");
    setRun(run + 1);
  };
  const row = "flex items-baseline gap-2";
  const dots = <span aria-hidden className="grow -translate-y-1 border-b border-dotted border-current/45" />;

  return (
    <section className={cn("flex w-full max-w-96 flex-col items-center", className)} {...props}>
      {/* Cut off at the slot, and nowhere else. */}
      <div className="relative z-1 -mb-4 w-76 max-w-[calc(100%-3rem)] pt-16 [clip-path:inset(-10rem_-10rem_0)] [perspective:44rem]">
        <div
          key={run}
          ref={sheet}
          data-state={state}
          onPointerDown={(event) => {
            if (state !== "done" || event.button) return;
            grip.current = { x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!grip.current) return;
            const up = Math.max(0, grip.current.y - event.clientY);
            const side = event.clientX - grip.current.x;
            if (up > 84) return tear(side / 40);
            // It gives a little, goes tight, and then it is off.
            event.currentTarget.style.setProperty("--pull", `${-up * 0.2}px`);
            event.currentTarget.style.setProperty("--curl", `${9 - up * 0.08}deg`);
          }}
          onLostPointerCapture={(event) => {
            grip.current = null;
            event.currentTarget.style.setProperty("--pull", "0px");
            event.currentTarget.style.setProperty("--curl", "9deg");
          }}
          className={cn(
            "relative font-mono text-[0.8125rem]/5 text-[#26231f] transform-3d [--paper:#fbf9f4]",
            state === "torn"
              ? "[transform:translate(0,-1.75rem)_rotate(var(--lean))] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.2,1.9,.4,1)]"
              : "[transform:translateY(calc(var(--in,100%)+var(--pull,0px)))] motion-reduce:[transform:translateY(0.625rem)]",
            state === "done" && "cursor-grab touch-none select-none active:cursor-grabbing",
          )}
        >
          <Curl left={7} />
          <div className="drop-shadow-xl drop-shadow-black/15">
            <div className="bg-(--paper) px-6 pt-3 pb-7 [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/8px_100%]">
              <div data-line className="text-center">
                <h2 className="font-sans text-xl font-bold tracking-tight">{shop}</h2>
              </div>
              {details.map((line) => (
                <p key={line} data-line className="text-center">
                  {line}
                </p>
              ))}
              <ul className="mt-3 border-t border-dashed border-current/45 pt-3">
                {items.map((one) => (
                  <li key={one.name} data-line className={row}>
                    <span>
                      {one.name}
                      {(one.count ?? 1) > 1 && ` x${one.count}`}
                    </span>
                    {dots}
                    <span>{format.format((whole(one.price) * (one.count ?? 1)) / unit)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 border-t border-dashed border-current/45 pt-3">
                {extras.map((one) => (
                  <div key={one.label} data-line className={row}>
                    <dt>{one.label}</dt>
                    {dots}
                    <dd>{format.format(one.amount)}</dd>
                  </div>
                ))}
                <div data-line="slow" className="mt-1 flex items-baseline justify-between text-xl font-bold">
                  <dt>Total</dt>
                  <dd>{format.format(total / unit)}</dd>
                </div>
              </dl>
              <div data-line="slow" className="mt-4">
                <svg role="img" aria-label={`Order ${number}`} viewBox={`0 0 ${code.width} 1`} preserveAspectRatio="none" shapeRendering="crispEdges" className="h-12 w-full">
                  <path d={code.path} fill="currentColor" />
                </svg>
                <p aria-hidden className="mt-1 text-center tracking-[0.3em]">
                  {number}
                </p>
              </div>
              {footer && (
                <p data-line className="mt-3 text-center text-balance">
                  {footer}
                </p>
              )}
            </div>
          </div>
        </div>
        <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-linear-to-t from-black/30 to-transparent transition-opacity", (state === "torn" || state === "waiting") && "opacity-0")} />
      </div>
      <div className="relative flex h-24 w-full items-end justify-between rounded-3xl bg-[linear-gradient(#3a3733,#23211e)] py-3 pr-3 pl-5 text-white shadow-xl ring-1 ring-white/10 ring-inset">
        <span aria-hidden className="absolute inset-x-4 top-2.5 h-2.5 rounded-full bg-black shadow-[inset_0_2px_3px_#000,0_1px_0_rgb(255_255_255/0.14)]" />
        <span role="status" className="flex h-11 items-center gap-2.5 text-sm text-white/80">
          <span aria-hidden className={cn("size-2 rounded-full", state === "printing" ? "bg-[#f5b944] motion-safe:animate-pulse" : "bg-[#5fd08a]")} />
          {state === "printing" ? "Printing" : `Order ${number}`}
        </span>
        <button
          type="button"
          disabled={state === "waiting" || state === "printing"}
          onClick={() => (state === "torn" ? again() : tear())}
          className="h-11 rounded-xl bg-white/12 px-4 text-sm font-medium outline-none hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-white/70 disabled:opacity-45 motion-safe:transition-[opacity,background-color]"
        >
          {state === "torn" ? againLabel : tearLabel}
        </button>
      </div>
    </section>
  );
}
