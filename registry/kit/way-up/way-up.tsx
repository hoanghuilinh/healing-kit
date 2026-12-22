"use client";

import * as React from "react";
import { ArrowDownIcon, ArrowUpIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface WayUpProps extends Omit<React.ComponentProps<"button">, "children"> {
  /** What is being read. Leave it out for the whole page. */
  target?: React.RefObject<HTMLElement | null>;
  /** Words a minute, to say how long is left. 0 leaves the time out. */
  pace?: number;
  /** Screens to scroll before the button shows up. */
  after?: number;
  /** What it says on the way up. */
  label?: string;
}

/** Takes you to the top of a long page, shows how much is left on the way, and then offers to bring you back to your place. */
export function WayUp({ ref, target, pace = 220, after = 0.8, label = "Back to the top", className, onClick, ...props }: WayUpProps) {
  const button = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(ref, () => button.current!);
  const [shown, setShown] = React.useState(false);
  const [left, setLeft] = React.useState("");
  /** The place that was left, while standing at the top. */
  const [place, setPlace] = React.useState<{ y: number; name: string } | null>(null);
  const riding = React.useRef(false);

  React.useEffect(() => {
    let [frame, words] = [0, 0];
    const count = () => (words = (target?.current ?? document.body).innerText.split(/\s+/).length);
    const read = () => {
      frame = 0;
      const box = (target?.current ?? document.documentElement).getBoundingClientRect();
      const [far, whole] = [-box.top, Math.max(1, box.height - window.innerHeight)];
      const done = Math.min(1, Math.max(0, far / whole));
      button.current?.style.setProperty("--read", String(done));
      if (window.scrollY < 4) riding.current = false;
      const deep = window.scrollY > window.innerHeight * after;
      // On the way up the old place is kept. Scrolling down by hand means a new one is on its way.
      if (deep && !riding.current) setPlace(null);
      setShown(deep);
      const minutes = pace > 0 ? ((1 - done) * words) / pace : 0;
      setLeft(done > 0.985 ? "That was all" : minutes < 1 ? "Less than a minute left" : `${Math.round(minutes)} min left`);
    };
    const scrolled = () => (frame ||= requestAnimationFrame(read));
    count();
    read();
    // Pictures and fonts that arrive late change where things are.
    const watch = new ResizeObserver(() => {
      count();
      scrolled();
    });
    watch.observe(target?.current ?? document.body);
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("scroll", scrolled);
    };
  }, [target, pace, after]);

  const ride = (top: number) => window.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  const press = () => {
    if (place) {
      ride(place.y);
      return setPlace(null);
    }
    const above = Array.from((target?.current ?? document).querySelectorAll<HTMLElement>("h2, h3")).filter((node) => node.getBoundingClientRect().top < window.innerHeight * 0.4);
    riding.current = true;
    setPlace({ y: window.scrollY, name: above.at(-1)?.innerText ?? "" });
    ride(0);
  };
  const back = place !== null;
  const open = shown || back;

  return (
    <button
      ref={button}
      type="button"
      inert={!open}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) press();
      }}
      className={cn(
        "fixed right-4 bottom-4 z-30 flex h-13 max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full border bg-popover/90 pr-5 pl-1.5 text-sm font-medium text-foreground shadow-lg shadow-black/8 backdrop-blur-lg transition-[opacity,translate,scale] duration-300 ease-out outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-97 motion-reduce:transition-none sm:right-6 sm:bottom-6",
        !open && "translate-y-4 opacity-0",
        className,
      )}
      {...props}
    >
      <span aria-hidden className="relative grid size-10 shrink-0 place-items-center">
        <svg viewBox="0 0 40 40" className={cn("absolute inset-0 -rotate-90 transition-opacity duration-300", back && "opacity-0")}>
          <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="2.5" className="opacity-12" />
          <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" pathLength="1" strokeDasharray="1.001" style={{ strokeDashoffset: "calc(1 - var(--read, 0))" }} />
        </svg>
        {[ArrowUpIcon, ArrowDownIcon].map((Icon, i) => (
          <Icon key={i} size={19} className={cn("absolute transition-[opacity,rotate] duration-300 motion-reduce:transition-none", Number(back) !== i && (i ? "-rotate-90 opacity-0" : "rotate-90 opacity-0"))} />
        ))}
      </span>
      <span className="min-w-0 text-left">
        {back ? (
          <span className="block truncate">Back to {place.name ? `“${place.name}”` : "where you were"}</span>
        ) : (
          <>
            <span className="sr-only">{label}. </span>
            {pace > 0 ? left : <span aria-hidden>{label}</span>}
          </>
        )}
      </span>
    </button>
  );
}
