"use client";

import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface TraySlide {
  src: string;
  alt: string;
  title?: string;
  text?: string;
}

export interface SlideTrayProps extends Omit<React.ComponentProps<"section">, "children"> {
  slides: TraySlide[];
  /** What the slides are about, for screen readers. */
  label: string;
  /** Width of a slide, as a part of the tray. */
  size?: number;
  /** How much the picture lags behind its frame, from 0 to 1. */
  drift?: number;
  /** Corners, in pixels. */
  radius?: number;
}

/** Image carousel on real scrolling, so a finger, a wheel, a mouse or the keys all work. Pictures lag behind their frames a little. */
export function SlideTray({ slides, label, size = 0.72, drift = 0.5, radius = 24, className, style, ...props }: SlideTrayProps) {
  const track = React.useRef<HTMLUListElement>(null);
  const bars = React.useRef<HTMLDivElement>(null);
  const [now, setNow] = React.useState(0);
  const grab = React.useRef<{ x: number; left: number; moved: boolean; speed: number; at: number } | null>(null);

  const go = (to: number, how: ScrollBehavior = "smooth") => {
    const box = track.current!;
    const slide = box.children[Math.max(0, Math.min(slides.length - 1, to))] as HTMLElement;
    box.scrollTo({ left: slide.offsetLeft - (box.clientWidth - slide.offsetWidth) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : how });
  };

  // Everything that moves is read from the scroll, so nothing can get out of step with the finger.
  React.useEffect(() => {
    const [box, dots] = [track.current!, bars.current!];
    let frame = 0;
    const read = () => {
      frame = 0;
      const middle = box.scrollLeft + box.clientWidth / 2;
      const all = Array.from(box.children) as HTMLElement[];
      const off = all.map((slide) => (slide.offsetLeft + slide.offsetWidth / 2 - middle) / slide.offsetWidth);
      all.forEach((slide, i) => slide.style.setProperty("--off", Math.max(-1.2, Math.min(1.2, off[i])).toFixed(4)));
      Array.from(dots.children).forEach((bar, i) => (bar as HTMLElement).style.setProperty("--near", Math.max(0, 1 - Math.abs(off[i])).toFixed(4)));
      setNow(off.reduce((best, one, i) => (Math.abs(one) < Math.abs(off[best]) ? i : best), 0));
    };
    const soon = () => (frame ||= requestAnimationFrame(read));
    read();
    box.addEventListener("scroll", soon, { passive: true });
    const resize = new ResizeObserver(soon);
    resize.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener("scroll", soon);
      resize.disconnect();
    };
  }, [slides.length, size]);

  const drop = () => {
    const held = grab.current;
    grab.current = null;
    const box = track.current!;
    if (!held?.moved) return;
    // Lands where the throw would carry it.
    const middle = box.scrollLeft + box.clientWidth / 2 - held.speed * 180;
    const all = Array.from(box.children) as HTMLElement[];
    const away = all.map((slide) => Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle));
    go(away.indexOf(Math.min(...away)));
    const settle = () => (box.style.scrollSnapType = "");
    box.addEventListener("scrollend", settle, { once: true });
    setTimeout(settle, 900);
  };
  const button = "grid size-11 place-items-center rounded-full border bg-background text-foreground outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-35";

  return (
    <section aria-roledescription="carousel" aria-label={label} className={cn("@container w-full", className)} style={{ "--part": size, "--drift": drift, "--round": `${radius}px`, ...style } as React.CSSProperties} {...props}>
      <ul
        ref={track}
        tabIndex={0}
        aria-label={label}
        onKeyDown={(event) => {
          const to = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: slides.length - 1 }[event.key];
          if (to === undefined) return;
          event.preventDefault();
          go(to);
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button) return;
          grab.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false, speed: 0, at: event.timeStamp };
        }}
        onPointerMove={(event) => {
          const held = grab.current;
          if (!held) return;
          const box = event.currentTarget;
          if (!held.moved && Math.abs(event.clientX - held.x) < 4) return;
          if (!held.moved) {
            held.moved = true;
            box.setPointerCapture(event.pointerId);
            box.style.scrollSnapType = "none";
          }
          const left = held.left - (event.clientX - held.x);
          held.speed = held.speed * 0.6 + ((box.scrollLeft - left) / Math.max(1, event.timeStamp - held.at)) * 0.4;
          held.at = event.timeStamp;
          box.scrollLeft = left;
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
        className="relative flex cursor-grab snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain rounded-(--round) px-[calc((100%-var(--w))/2)] [--w:max(var(--part)*100cqw,min(100cqw-3rem,20rem))] outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <li key={slide.src} aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} className="relative w-(--w) shrink-0 snap-center overflow-hidden rounded-(--round) bg-black text-white" style={{ aspectRatio: "3 / 2" }}>
            <img src={slide.src} alt={slide.alt} draggable={false} className="absolute inset-y-0 -left-[15%] h-full w-[130%] max-w-none object-cover" style={{ translate: "calc(var(--off, 0) * var(--drift) * -22%)" }} />
            {(slide.title || slide.text) && (
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent p-5 pt-20 sm:p-7 sm:pt-24" style={{ opacity: "calc(1.15 - max(var(--off, 0), -1 * var(--off, 0)) * 2)" }}>
                {slide.title && <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">{slide.title}</h3>}
                {slide.text && <p className="mt-1 max-w-[44ch] text-sm leading-relaxed text-pretty sm:text-base">{slide.text}</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-center gap-4">
        <button type="button" aria-label="Previous slide" disabled={now === 0} onClick={() => go(now - 1)} className={button}>
          <ArrowLeftIcon size={18} />
        </button>
        <div ref={bars} aria-hidden className="flex items-center gap-1.5">
          {slides.map((slide, i) => (
            <span key={slide.src} className="h-1.5 rounded-full bg-foreground" style={{ width: `calc(6px + var(--near, ${i ? 0 : 1}) * 22px)`, opacity: `calc(0.25 + var(--near, ${i ? 0 : 1}) * 0.75)` }} />
          ))}
        </div>
        <button type="button" aria-label="Next slide" disabled={now === slides.length - 1} onClick={() => go(now + 1)} className={button}>
          <ArrowRightIcon size={18} />
        </button>
      </div>
    </section>
  );
}
