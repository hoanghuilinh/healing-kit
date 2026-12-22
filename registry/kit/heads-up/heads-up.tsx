"use client";

import * as React from "react";
import { ArrowRightIcon, ChevronDownIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface HeadsUpNote {
  text: React.ReactNode;
  /** Ends the line with a link. */
  action?: string;
  href?: string;
}

export interface HeadsUpProps extends Omit<React.ComponentProps<"section">, "children"> {
  notes: HeadsUpNote[];
  /** Milliseconds before the next note rolls in. 0 waits for a click. */
  every?: number;
  /** Milliseconds it takes to roll up the whole strip. */
  duration?: number;
  /** Stays at the top while the page scrolls. */
  sticky?: boolean;
  /** A name to remember it by. Once peeled off it stays off for this visitor, until you change the name. */
  remember?: string;
  onPeel?: () => void;
}

const never = () => () => {};
const read = (key?: string) => {
  try {
    return Boolean(key && localStorage.getItem(`heads-up:${key}`));
  } catch {
    return false;
  }
};

/** News on a strip of tape across the top of the page. Read it, or grab the corner and peel it off. */
export function HeadsUp({ ref, notes, every = 6000, duration = 650, sticky = false, remember, onPeel, "aria-label": label = "News", className, ...props }: HeadsUpProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const tape = React.useRef<HTMLDivElement>(null);
  const [[at, was], setAt] = React.useState([0, -1]);
  const [asked, setAsked] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const [off, setOff] = React.useState<"" | "closing" | "gone">("");
  // Until the browser says whether it was peeled off before, there is nothing to show.
  const old = React.useSyncExternalStore(never, () => read(remember), () => Boolean(remember));
  const pull = React.useRef({ frame: 0, at: 0, from: 0, moved: false, down: false });

  const step = (by = 1) => setAt(([now]) => [(now + by + notes.length) % notes.length, now]);
  React.useEffect(() => {
    if (!every || held || notes.length < 2 || off || old) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setTimeout(() => !calm.matches && !document.hidden && setAt(([now]) => [(now + 1) % notes.length, now]), every);
    return () => clearTimeout(timer);
  }, [at, every, held, notes.length, off, old]);
  React.useEffect(() => {
    const now = pull.current;
    return () => cancelAnimationFrame(now.frame);
  }, []);

  /** `share` is how much of the strip is off the page, from 0 to 1. */
  const put = (share: number) => {
    const node = tape.current!;
    pull.current.at = share;
    const wide = node.offsetWidth;
    // The more tape, the thicker the roll.
    const roll = Math.min(share * wide * 1.4, 12 + share * 26);
    node.style.setProperty("--roll", `${roll.toFixed(1)}px`);
    node.style.setProperty("--off", `${(share * (wide + 40)).toFixed(1)}px`);
  };
  const glide = (to: number, time: number, then?: () => void) => {
    const now = pull.current;
    cancelAnimationFrame(now.frame);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      put(to === 1 ? 0 : to);
      return then?.();
    }
    const [from, start] = [now.at, performance.now()];
    const run = (clock: number) => {
      const t = Math.min(1, Math.max(0, clock - start) / time);
      // Sticks for a moment, then comes off in one go.
      put(from + (to - from) * (to === 1 ? t * t * (2.2 - 1.2 * t) : 1 - (1 - t) ** 3));
      if (t < 1) now.frame = requestAnimationFrame(run);
      else then?.();
    };
    now.frame = requestAnimationFrame(run);
  };
  const peel = () => {
    if (off) return;
    setOff("closing");
    glide(1, duration * (1 - pull.current.at * 0.6), () => {
      try {
        if (remember) localStorage.setItem(`heads-up:${remember}`, "1");
      } catch {}
      setOff("gone");
      onPeel?.();
    });
  };

  if (old && !off) return null;
  return (
    <section
      ref={root}
      aria-label={label}
      data-gone={off === "gone" || undefined}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={cn("grid w-full grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out data-gone:grid-rows-[0fr] motion-reduce:transition-none", remember && "starting:grid-rows-[0fr]", sticky && "sticky top-0 z-40")}
      {...props}
    >
      <div className="min-h-0 overflow-clip">
        {off !== "gone" && (
          <div
            ref={tape}
            className={cn("relative flex items-stretch bg-primary text-sm font-medium text-primary-foreground", className)}
            // Everything right of the roll is off the page already.
            style={{ clipPath: "inset(0 calc(var(--off, 0px) - var(--roll, 0px)) 0 0)" }}
          >
            {notes.length > 1 ? (
              <button type="button" onClick={() => (setAsked(true), step())} className="flex min-h-11 shrink-0 items-center gap-1 rounded-md pr-2 pl-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-current/50 focus-visible:ring-inset">
                <span aria-hidden>
                  {at + 1}/{notes.length}
                </span>
                <span className="sr-only">
                  Note {at + 1} of {notes.length}, show the next
                </span>
                <ChevronDownIcon size={14} />
              </button>
            ) : (
              <span className="w-11 shrink-0" />
            )}
            <ul aria-live={asked ? "polite" : "off"} className="grid min-w-0 flex-1 overflow-clip">
              {notes.map(({ text, action, href }, i) => (
                <li
                  key={i}
                  inert={i !== at}
                  className={cn(
                    "col-start-1 row-start-1 flex items-center justify-center px-2 py-2 text-center text-balance motion-reduce:transition-none",
                    i === at ? "transition-[translate,opacity] duration-500 ease-out" : i === was ? "-translate-y-full opacity-0 transition-[translate,opacity] duration-500 ease-out" : "translate-y-full opacity-0",
                  )}
                >
                  <span>
                    {text}
                    {action && (
                      <>
                        {" "}
                        <a href={href} className="group/link relative inline-flex items-center gap-1 rounded-sm font-semibold whitespace-nowrap underline underline-offset-4 outline-none after:absolute after:-inset-2.5 focus-visible:ring-3 focus-visible:ring-current/50">
                          {action}
                          <ArrowRightIcon size={14} className="transition-[translate] group-hover/link:translate-x-0.5 motion-reduce:transition-none" />
                        </a>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              aria-label="Peel it off"
              onClick={() => !pull.current.moved && peel()}
              onPointerEnter={(event) => event.pointerType === "mouse" && !off && !pull.current.down && glide(11 / tape.current!.offsetWidth, 180)}
              onPointerLeave={() => !off && !pull.current.down && glide(0, 220)}
              onPointerDown={(event) => {
                if (event.button || off) return;
                cancelAnimationFrame(pull.current.frame);
                Object.assign(pull.current, { from: event.clientX, moved: false, down: true });
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const now = pull.current;
                if (!now.down) return;
                const by = now.from - event.clientX;
                if (by > 6) now.moved = true;
                if (now.moved) put(Math.min(0.96, Math.max(0, (by + 11) / tape.current!.offsetWidth)));
              }}
              onPointerUp={() => {
                const now = pull.current;
                if (now.down && now.moved) (now.at > 0.25 ? peel : () => glide(0, 260))();
                now.down = false;
              }}
              onPointerCancel={() => {
                pull.current.down = false;
                glide(0, 260);
              }}
              className="grid w-13 shrink-0 cursor-grab touch-none place-items-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-current/50 focus-visible:ring-inset active:cursor-grabbing"
            >
              <XmarkIcon size={17} />
            </button>
            {/* The roll shows the back of the tape, and leans its shadow on what is still stuck. */}
            <span aria-hidden className="pointer-events-none absolute inset-y-0 bg-inherit" style={{ right: "calc(var(--off, 0px) - var(--roll, 0px))", width: "var(--roll, 0px)" }}>
              <span className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/.28),rgb(255_255_255/.5)_24%,rgb(255_255_255/.32)_52%,rgb(0_0_0/.12)_78%,rgb(0_0_0/.38))]" />
              <span className="absolute inset-y-0 right-full w-[max(0px,var(--roll,0px))] bg-linear-to-l from-black/30 to-transparent" />
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
