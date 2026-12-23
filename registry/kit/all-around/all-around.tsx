"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface AllAroundStop {
  /** Degrees from the first picture. */
  at: number;
  label: string;
  text?: React.ReactNode;
  /** Where on the picture it is once it faces you, in percent from the left and from the top. */
  pin?: [number, number];
}

export interface AllAroundProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** A film of one full turn, or the same film in a few formats. A phone and a cake stand are enough to make one. Encode it with a keyframe every few pictures. */
  src: string | { src: string; type: string }[];
  /** The first picture of the film. */
  poster?: string;
  /** What is turning, for people who cannot see it. */
  name: string;
  /** Sides worth seeing. They are marked on the ring, and there is a button for each. */
  stops?: AllAroundStop[];
  /** Degrees it turns when you drag from one edge to the other. */
  reach?: number;
  /** Seconds it takes to come to rest after you let go. */
  glide?: number;
  /** The ring on the ground, in percent of the picture: how far down its middle is, how wide it is, and how many degrees the camera looks down on it. `false` leaves it out. */
  ring?: { y: number; width: number; tilt: number } | false;
}

const round = (degrees: number) => ((degrees % 360) + 360) % 360;
/** The short way around from one side to another. */
const between = (from: number, to: number) => round(to - from + 180) - 180;
const ticks = Array.from({ length: 72 }, (_, i) => {
  const [x, y] = [Math.sin((i * Math.PI) / 36), Math.cos((i * Math.PI) / 36)];
  const inner = i % 6 ? 96.5 : 93;
  return `M${(x * inner).toFixed(2)} ${(y * inner).toFixed(2)}L${(x * 99).toFixed(2)} ${(y * 99).toFixed(2)}`;
}).join("");

/** Something you can pick up and turn. Drag it, throw it, or go straight to the side you came for. */
export function AllAround({ ref, src, poster, name, stops = [], reach = 300, glide = 0.35, ring = { y: 72.7, width: 77, tilt: 12.3 }, className, ...props }: AllAroundProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const plate = React.useRef<HTMLDivElement>(null);
  const video = React.useRef<HTMLVideoElement>(null);
  const turn = React.useRef<(to: number, by?: "way" | "side") => void>(undefined);
  const [side, setSide] = React.useState(() => stops.findIndex((stop) => !round(stop.at)));
  const [touched, setTouched] = React.useState(false);
  const files = JSON.stringify(typeof src === "string" ? [{ src, type: "" }] : src);

  /** The side that faces you, if you stopped at one. */
  const facing = (at: number, slack: number) => stops.findIndex((stop) => Math.abs(between(at, stop.at)) <= slack);
  const tell = React.useEffectEvent((node: HTMLElement, at: number) => {
    const here = facing(at, 12);
    node.style.setProperty("--turn", `${at.toFixed(2)}deg`);
    node.setAttribute("aria-valuenow", String(Math.round(round(at)) % 360));
    node.setAttribute("aria-valuetext", here < 0 ? `Turned ${Math.round(round(at))} degrees` : stops[here].label);
    if (here !== side) setSide(here);
  });
  /** Where a throw ends. It gives in to a side that is close by. */
  const settle = React.useEffectEvent((to: number) => {
    const here = facing(to, 16);
    return here < 0 ? to : to + between(to, stops[here].at);
  });
  const pace = React.useEffectEvent(() => ({ reach, glide: Math.max(0.05, glide) }));
  const touch = React.useEffectEvent(() => setTouched(true));

  React.useEffect(() => {
    const [node, film] = [plate.current!, video.current!];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = new AbortController();
    const { signal } = stop;
    let [at, to, speed, soft, frame, last, url] = [0, 0, 0, 0.35, 0, 0, ""];
    let hold: { x: number; at: number; trail: [number, number][] } | undefined;
    let fresh = true;

    // One picture at a time. The next one is asked for when the last one has arrived, so a fast hand never builds up a queue.
    const show = () => {
      if (!film.duration || film.seeking) return;
      const time = Math.min(film.duration - 0.005, (round(at) / 360 + 0.002) * film.duration);
      if (Math.abs(film.currentTime - time) > 0.008) film.currentTime = time;
    };
    const tick = (stamp: number) => {
      const step = Math.max(0, stamp - last) / 1000;
      last = stamp;
      // A spring without a bounce: it leaves softly, and it takes over the speed of a throw.
      const [pull, away] = [1 / soft, at - to];
      const push = speed + pull * away;
      const fade = Math.exp(-pull * step);
      at = to + (away + push * step) * fade;
      speed = (speed - pull * push * step) * fade;
      if (Math.abs(at - to) < 0.1 && Math.abs(speed) < 1) [at, speed] = [to, 0];
      show();
      tell(node, at);
      frame = at === to ? 0 : requestAnimationFrame(tick);
    };
    const go = (next: number, slow: number) => {
      [to, soft] = [next, slow];
      if (calm.matches) {
        [at, speed] = [to, 0];
        show();
        return tell(node, at);
      }
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const mine = () => {
      fresh = false;
      touch();
    };
    turn.current = (next, by) => {
      mine();
      go(by === "side" ? to + between(to, next) : to + next, by === "side" ? 0.22 : 0.09);
    };

    const down = (event: PointerEvent) => {
      if (event.button) return;
      mine();
      cancelAnimationFrame(frame);
      [frame, speed] = [0, 0];
      hold = { x: event.clientX, at, trail: [[event.timeStamp, at]] };
      node.setPointerCapture(event.pointerId);
      node.dataset.held = "";
    };
    const move = (event: PointerEvent) => {
      if (!hold) return;
      at = to = hold.at + ((event.clientX - hold.x) / node.clientWidth) * pace().reach;
      hold.trail = [...hold.trail.filter(([time]) => event.timeStamp - time < 90), [event.timeStamp, at]];
      show();
      tell(node, at);
    };
    const up = (event: PointerEvent) => {
      if (!hold) return;
      // Only the last moment counts. Someone who stops first and lets go then has not thrown it.
      const [since, from] = hold.trail.find(([time]) => event.timeStamp - time < 90) ?? [0, at];
      const time = (event.timeStamp - since) / 1000;
      speed = event.type === "pointerup" && time > 0.004 && !calm.matches ? Math.max(-900, Math.min(900, (at - from) / time)) : 0;
      hold = undefined;
      delete node.dataset.held;
      go(settle(at + speed * pace().glide), pace().glide);
    };
    node.addEventListener("pointerdown", down, { signal });
    node.addEventListener("pointermove", move, { signal });
    node.addEventListener("pointerup", up, { signal });
    node.addEventListener("pointercancel", up, { signal });

    const load = async () => {
      const list: { src: string; type: string }[] = JSON.parse(files);
      const pick = list.find((one) => one.type && film.canPlayType(one.type)) ?? list[0];
      try {
        // All of it up front. Then no picture ever has to wait for the network.
        const answer = await fetch(pick.src, { signal });
        if (!answer.ok) throw new Error();
        const data = await answer.blob();
        if (signal.aborted) return;
        url = URL.createObjectURL(data);
        film.onerror = () => ((film.onerror = null), (film.src = pick.src));
        film.src = url;
      } catch {
        if (!signal.aborted) film.src = pick.src;
      }
    };
    let seen = false;
    // One slow turn the first time you see it, so you know that it turns.
    const greet = () => {
      if (!fresh || !seen || !film.duration || calm.matches) return;
      fresh = false;
      go(360, 0.55);
    };
    const near = new IntersectionObserver(([entry]) => entry.isIntersecting && !film.src && void load(), { rootMargin: "60% 0px" });
    const inside = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting;
        greet();
      },
      { threshold: 0.6 },
    );
    near.observe(node);
    inside.observe(node);
    film.addEventListener("loadeddata", () => (show(), greet()), { signal });
    film.addEventListener("seeked", show, { signal });
    // Some phones show no picture until a film has played for a moment, and only after a touch.
    node.addEventListener("pointerdown", () => void film.play().then(() => film.pause(), () => {}), { once: true, signal });
    return () => {
      stop.abort();
      near.disconnect();
      inside.disconnect();
      cancelAnimationFrame(frame);
      film.onerror = null;
      film.removeAttribute("src");
      film.load();
      if (url) URL.revokeObjectURL(url);
    };
  }, [files]);

  const keys = (event: React.KeyboardEvent) => {
    const step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[event.key];
    const next = { PageDown: 1, PageUp: -1 }[event.key];
    if (step) turn.current?.(step);
    else if (event.key === "Home") turn.current?.(0, "side");
    else if (next && stops.length) {
      const here = Number(event.currentTarget.getAttribute("aria-valuenow"));
      const order = [...stops].sort((a, b) => round(a.at - here) - round(b.at - here)).filter((stop) => round(stop.at - here) > 1 && round(stop.at - here) < 359);
      if (order.length) turn.current?.(order.at(next > 0 ? 0 : -1)!.at, "side");
    } else return;
    event.preventDefault();
  };
  const here = stops[side];

  return (
    <div ref={root} className={cn("@container w-full", className)} {...props}>
      <div
        ref={plate}
        role="slider"
        tabIndex={0}
        aria-label={`Turn ${name}`}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={0}
        aria-valuetext={stops.find((stop) => !round(stop.at))?.label ?? "Turned 0 degrees"}
        onKeyDown={keys}
        className="relative aspect-4/3 w-full cursor-grab touch-pan-y overflow-hidden rounded-3xl bg-[#e8e3d9] outline-none select-none @container-[size] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background data-held:cursor-grabbing"
      >
        <video ref={video} poster={poster} muted playsInline preload="none" tabIndex={-1} aria-hidden className="pointer-events-none absolute inset-0 size-full object-cover" />
        {ring && (
          // Only the near half shows. The far one runs behind the thing, and a film cannot be looked behind.
          <div aria-hidden className="pointer-events-none absolute inset-0 perspective-[400cqh]" style={{ maskImage: `linear-gradient(transparent ${ring.y - 2}%, #000 ${ring.y + 9}%)` }}>
            <div className="absolute left-1/2 aspect-square -translate-1/2" style={{ top: `${ring.y}%`, width: `${ring.width}%`, transform: `rotateX(${90 - ring.tilt}deg)` }}>
              <svg viewBox="-100 -100 200 200" className="size-full overflow-visible text-black/50" style={{ transform: "rotate(calc(var(--turn, 0deg) * -1))" }}>
                <circle r="99" fill="none" stroke="currentColor" strokeWidth=".35" />
                <path d={ticks} stroke="currentColor" strokeWidth=".5" />
                {stops.map((stop, i) => (
                  <circle key={stop.label} r={i === side ? 3.4 : 2.2} cy="86" transform={`rotate(${stop.at})`} className="fill-black transition-[r] duration-200" />
                ))}
              </svg>
            </div>
          </div>
        )}
        {stops.map(
          (stop, i) =>
            stop.pin && (
              <span
                key={stop.label}
                aria-hidden
                className={cn("pointer-events-none absolute grid size-9 -translate-1/2 place-items-center rounded-full bg-white/25 shadow-[0_0_0_1.5px_white] transition-[opacity,scale] duration-300 motion-reduce:transition-none", i === side && touched ? "opacity-100" : "scale-60 opacity-0")}
                style={{ left: `${stop.pin[0]}%`, top: `${stop.pin[1]}%` }}
              >
                <span className="size-2 rounded-full bg-white shadow-[0_0_4px_#0008]" />
              </span>
            ),
        )}
        <span aria-hidden className={cn("pointer-events-none absolute bottom-2.5 left-4 text-xs font-medium text-black/60 @md:bottom-4 @md:left-5 @md:text-sm transition-opacity duration-500", touched && "opacity-0")}>
          Drag to turn it
        </span>
      </div>
      {stops.length > 0 && (
        <div className="mt-5 grid gap-x-8 gap-y-4 @2xl:grid-cols-[auto_minmax(0,1fr)]">
          <div className="flex flex-wrap gap-2">
            {stops.map((stop, i) => (
              <button
                key={stop.label}
                type="button"
                aria-pressed={i === side}
                onClick={() => turn.current?.(stop.at, "side")}
                className="h-11 rounded-full border px-4.5 text-sm font-medium outline-none transition-colors hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
              >
                {stop.label}
              </button>
            ))}
          </div>
          {stops.some((stop) => stop.text) && (
            // Every text takes its place, so the page below does not jump.
            <div aria-live="polite" className="grid max-w-prose text-pretty text-muted-foreground *:[grid-area:1/1]">
              {stops.map((stop, i) => (
                <p key={stop.label} className={cn("transition-opacity duration-300 motion-reduce:transition-none", stop !== here && "invisible opacity-0", i === side && "delay-75")}>
                  {stop.text}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
