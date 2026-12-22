"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeftIcon, ArrowRightIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface OpenFramePhoto {
  src: string;
  /** What is in it. Read out, and used to name the button. */
  alt: string;
  /** Real size of the file. Only the shape matters. */
  width: number;
  height: number;
  title?: string;
  caption?: string;
}

export interface OpenFrameProps extends Omit<React.ComponentProps<"ul">, "children"> {
  photos: OpenFramePhoto[];
  /** Height a row aims for, in pixels. Rows stretch a little so both sides line up, and are lower on phones. */
  row?: number;
  gap?: number;
  /** Time a photo takes to grow out of the wall, in milliseconds. */
  duration?: number;
}

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(0.25, 0.9, 0.25, 1)";

/** A wall of photos in straight rows, nothing cropped. Press one and it comes off the wall. Pull it down to hang it back. */
export function OpenFrame({ photos, row = 220, gap = 8, duration = 380, className, style, ref, ...props }: OpenFrameProps) {
  const wall = React.useRef<HTMLUListElement>(null);
  React.useImperativeHandle(ref, () => wall.current!);
  const stage = React.useRef<HTMLDivElement>(null);
  const back = React.useRef<HTMLDivElement>(null);
  const [at, setAt] = React.useState<number | null>(null);
  const open = at !== null;
  const leaving = React.useRef(false);
  const moved = React.useRef(false);
  // Where focus goes afterwards: the photo you ended on, not the one you started with.
  const home = React.useRef<HTMLElement | null>(null);
  const from = React.useRef<number | null>(null);
  const drag = React.useRef<{ x: number; y: number; dx: number; dy: number; way: "" | "x" | "y"; time: number } | null>(null);

  const thumb = (i: number) => wall.current?.querySelector<HTMLElement>(`[data-photo="${i}"]`);
  const big = (i: number) => stage.current?.querySelector<HTMLElement>(`[data-big="${i}"] img`);
  /** The move that puts the big photo exactly over its place on the wall. */
  const overThumb = (i: number) => {
    const [small, large] = [thumb(i)?.getBoundingClientRect(), big(i)?.getBoundingClientRect()];
    if (!small || !large?.width) return "none";
    return `translate(${small.left + small.width / 2 - large.left - large.width / 2}px, ${small.top + small.height / 2 - large.top - large.height / 2}px) scale(${small.width / large.width}, ${small.height / large.height})`;
  };

  // Runs when the photo is in the page, before it is painted.
  const enter = (node: HTMLDivElement | null) => {
    stage.current = node;
    if (!node || at === null || from.current !== null) return;
    from.current = at;
    if (still()) return;
    big(at)?.animate([{ transform: overThumb(at) }, { transform: "none" }], { duration, easing: EASE });
    back.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.7, easing: "ease-out" });
  };

  const leave = async () => {
    if (at === null || leaving.current) return;
    leaving.current = true;
    home.current = thumb(at) ?? null;
    home.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    const image = big(at);
    if (image && !still()) {
      const now = getComputedStyle(image).transform;
      const dim = getComputedStyle(back.current!).opacity;
      image.style.transform = "";
      const target = overThumb(at);
      node(stage.current, "[data-words]")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
      back.current!.animate([{ opacity: dim }, { opacity: 0 }], { duration: duration * 0.7, easing: "ease-in", fill: "forwards" });
      await image.animate([{ transform: now }, { transform: target }], { duration: duration * 0.75, easing: "cubic-bezier(0.4, 0, 0.15, 1)", fill: "forwards" }).finished.catch(() => {});
    }
    leaving.current = false;
    from.current = null;
    setAt(null);
  };

  const step = (by: number, start = 0) => {
    if (at === null || leaving.current) return;
    const next = at + by;
    const strip = node(stage.current, "[data-strip]")!;
    strip.style.transform = "";
    if (next < 0 || next >= photos.length) {
      if (!still()) strip.animate([{ transform: `translateX(${start || -by * 28}px)` }, { transform: "none" }], { duration: 320, easing: EASE });
      return;
    }
    setAt(next);
    if (still()) return;
    // The strip already shows the next one in the middle, so it starts from where it was.
    strip.animate([{ transform: `translateX(${start + by * window.innerWidth}px)` }, { transform: "none" }], { duration: 340, easing: EASE });
  };

  const pull = (event: React.PointerEvent) => {
    const d = drag.current;
    if (!d || at === null) return;
    d.dx = event.clientX - d.x;
    d.dy = event.clientY - d.y;
    if (!d.way && Math.hypot(d.dx, d.dy) > 8) d.way = Math.abs(d.dx) > Math.abs(d.dy) ? "x" : "y";
    if (d.way) moved.current = true;
    if (d.way === "x") {
      const end = (at === 0 && d.dx > 0) || (at === photos.length - 1 && d.dx < 0);
      node(stage.current, "[data-strip]")!.style.transform = `translateX(${end ? d.dx * 0.25 : d.dx}px)`;
    }
    if (d.way === "y") {
      const down = Math.max(0, d.dy);
      big(at)!.style.transform = `translate(${d.dx * 0.6}px, ${d.dy > 0 ? d.dy : d.dy * 0.2}px) scale(${1 - Math.min(0.3, down / 1400)})`;
      back.current!.style.opacity = String(1 - Math.min(0.75, down / 420));
    }
  };
  const drop = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || at === null || !d.way) return;
    const quick = performance.now() - d.time < 260;
    if (d.way === "x") {
      const by = Math.abs(d.dx) > (quick ? 36 : window.innerWidth * 0.3) ? -Math.sign(d.dx) : 0;
      if (by) return step(by, at + by < 0 || at + by >= photos.length ? d.dx * 0.25 : d.dx);
      const strip = node(stage.current, "[data-strip]")!;
      strip.style.transform = "";
      return void (still() || strip.animate([{ transform: `translateX(${d.dx}px)` }, { transform: "none" }], { duration: 260, easing: EASE }));
    }
    if (d.dy > (quick ? 50 : 130)) return void leave();
    const image = big(at)!;
    const was = image.style.transform;
    image.style.transform = "";
    const dim = back.current!.style.opacity || "1";
    back.current!.style.opacity = "";
    if (still()) return;
    image.animate([{ transform: was }, { transform: "none" }], { duration: 260, easing: EASE });
    back.current!.animate([{ opacity: dim }, { opacity: 1 }], { duration: 260 });
  };

  const photo = open ? photos[at] : null;
  const round = "grid size-11 place-items-center rounded-full bg-secondary text-secondary-foreground outline-none hover:bg-secondary/80 focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-40";
  return (
    <>
      <ul ref={wall} className={cn("flex flex-wrap after:grow-99999 after:content-['']", className)} style={{ gap, ...style }} {...props}>
        {photos.map((one, i) => {
          const shape = one.width / one.height;
          return (
            <li key={one.src} className="min-w-0" style={{ flexGrow: shape * 100, flexBasis: `calc(${shape} * min(${row}px, 36vw))` }}>
              <button
                type="button"
                data-photo={i}
                aria-label={`Open: ${one.alt}`}
                onClick={() => setAt(i)}
                className={cn("group block w-full overflow-hidden rounded-xl bg-muted outline-offset-3 outline-ring focus-visible:outline-3", at === i && "opacity-0")}
                style={{ aspectRatio: shape }}
              >
                <img src={one.src} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none" />
              </button>
            </li>
          );
        })}
      </ul>

      <Dialog.Root
        open={open}
        onOpenChange={(next) => {
          if (!next) void leave();
        }}
      >
        <Dialog.Portal>
          <Dialog.Popup
            aria-label="Photo"
            initialFocus={stage}
            finalFocus={() => home.current ?? true}
            className="fixed inset-0 z-50 outline-none"
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") step(1);
              if (event.key === "ArrowLeft") step(-1);
            }}
          >
            <div ref={back} className="absolute inset-0 bg-background" />
            {photo && (
              <div ref={enter} tabIndex={-1} className="absolute inset-0 flex flex-col text-foreground outline-none">
                <div
                  className="relative min-h-0 flex-1 cursor-grab touch-none overflow-x-clip active:cursor-grabbing"
                  onPointerDown={(event) => {
                    if (event.button !== 0 || leaving.current) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    moved.current = false;
                    drag.current = { x: event.clientX, y: event.clientY, dx: 0, dy: 0, way: "", time: performance.now() };
                  }}
                  onPointerMove={pull}
                  onPointerUp={drop}
                  onPointerCancel={drop}
                  onClick={(event) => {
                    // A press beside the photo hangs it back.
                    const box = big(at!)!.getBoundingClientRect();
                    const inside = event.clientX > box.left && event.clientX < box.right && event.clientY > box.top && event.clientY < box.bottom;
                    if (!inside && !moved.current) void leave();
                  }}
                >
                  <div data-strip="" className="absolute inset-0">
                    {[at! - 1, at!, at! + 1].map((i) => {
                      const one = photos[i];
                      if (!one) return null;
                      const shape = one.width / one.height;
                      return (
                        <div key={i} data-big={i} aria-hidden={i !== at} className="absolute inset-0 grid place-items-center p-4 pb-2 [container-type:size] md:px-20 md:pt-8" style={{ left: `${(i - at!) * 100}%`, right: `${(at! - i) * 100}%` }}>
                          <img src={one.src} alt={i === at ? one.alt : ""} draggable={false} className="rounded-xl object-cover select-none" style={{ aspectRatio: shape, width: `min(100%, calc((100cqh - 2.5rem) * ${shape}))` }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div data-words="" className="flex items-center gap-4 px-4 pt-1 pb-4 transition-opacity duration-300 md:px-8 md:pb-6 starting:opacity-0">
                  <div aria-live="polite" className="min-h-12 min-w-0 flex-1">
                    <p className="truncate font-semibold">{photo.title ?? photo.alt}</p>
                    {photo.caption && <p className="line-clamp-2 text-sm text-muted-foreground">{photo.caption}</p>}
                  </div>
                  <p className="text-sm whitespace-nowrap text-muted-foreground tabular-nums max-sm:sr-only">
                    {at! + 1} of {photos.length}
                  </p>
                  <div className="flex gap-1.5">
                    <button type="button" aria-label="Previous photo" aria-disabled={at === 0} onClick={() => step(-1)} className={round}>
                      <ArrowLeftIcon size={20} />
                    </button>
                    <button type="button" aria-label="Next photo" aria-disabled={at === photos.length - 1} onClick={() => step(1)} className={round}>
                      <ArrowRightIcon size={20} />
                    </button>
                    <Dialog.Close aria-label="Hang it back" className={round}>
                      <XmarkIcon size={20} />
                    </Dialog.Close>
                  </div>
                </div>
              </div>
            )}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

const node = (root: Element | null, selector: string) => root?.querySelector<HTMLElement>(selector);
