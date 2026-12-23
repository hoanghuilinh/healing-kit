"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface RiseAndShineProps extends React.ComponentProps<"div"> {
  /** The page behind the blind. */
  children?: React.ReactNode;
  /** How far the loading is, from 0 to 1. Back at 0, the blind comes down again. Leave it out, and it counts the fonts and the pictures of the page by itself. */
  progress?: number;
  /** Cover the whole screen, or only the frame around the page. */
  cover?: "screen" | "frame";
  /** How many slats. */
  slats?: number;
  /** Color of the blind, by day. At night it is darker. */
  color?: string;
  /** What a screen reader says while it waits. */
  label?: string;
  /** What hangs on the cord. */
  cord?: string;
  /** Called once the blind is up. */
  onOpen?: () => void;
}

/** How thick one slat is in the bundle on top of the others, in px. */
const THICK = 3;
const RAIL = 14;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts what the page still waits for: its fonts, and the pictures that are not lazy. */
function useReady(page: React.RefObject<HTMLDivElement | null>, given?: number) {
  const [counted, setCounted] = React.useState(0);
  const mine = given === undefined;
  React.useEffect(() => {
    const node = page.current;
    if (!mine || !node) return;
    const pictures = Array.from(node.querySelectorAll("img")).filter((one) => one.loading !== "lazy" && !one.complete);
    const waits: Promise<unknown>[] = [document.fonts.ready, ...pictures.map((one) => new Promise((done) => ["load", "error"].forEach((name) => one.addEventListener(name, done, { once: true }))))];
    let live = true;
    let ready = 0;
    waits.forEach((one) => one.then(() => live && setCounted(++ready / waits.length)));
    return () => {
      live = false;
    };
  }, [mine, page]);
  return Math.min(1, Math.max(0, given ?? counted));
}

type Pull = { y: number; far: number; lift?: ReturnType<typeof lift> };

/** Everything that moves when the blind goes up. Made once, then played, or pulled along by hand. */
function lift(blind: HTMLElement) {
  const tall = blind.clientHeight;
  const slats = Array.from(blind.querySelectorAll<HTMLElement>("[data-slat]"));
  const count = slats.length;
  const way = tall + RAIL;
  const options: KeyframeAnimationOptions = { duration: 1000, easing: "linear", fill: "both" };
  // The bottom rail goes up at an even pace. A slat waits until the bundle on top of the rail gets to it, and then goes along.
  const all = slats.map((slat, i) => {
    const gap = tall - RAIL - (count - i) * THICK - ((i + 0.56) * tall) / count;
    const wait = Math.min(0.999, Math.max(0, gap / way));
    return slat.animate([{ translate: "0 0" }, { translate: "0 0", offset: wait }, { translate: `0 ${(wait - 1) * way}px` }], options);
  });
  blind.querySelectorAll("[data-rail]").forEach((rail) => all.push(rail.animate([{ translate: "0 0" }, { translate: `0 ${-way}px` }], options)));
  blind.querySelectorAll("[data-string]").forEach((string) => all.push(string.animate([{ scale: "1 1" }, { scale: `1 ${-RAIL / tall}` }], options)));
  blind.querySelectorAll("[data-dawn]").forEach((dawn) => all.push(dawn.animate([{ opacity: 1 }, { opacity: 0 }], options)));
  all.forEach((one) => one.pause());
  return {
    /** How high it is now, from 0 to 1. */
    at: () => Number(all[0].currentTime ?? 0) / 1000,
    /** Moves it to this height at once. */
    to: (part: number) =>
      all.forEach((one) => {
        one.pause();
        one.currentTime = part * 1000;
      }),
    /** Lets it run up, or back down. */
    run: (rate: number) => {
      all.forEach((one) => {
        one.playbackRate = rate;
        one.play();
      });
      return Promise.all(all.map((one) => one.finished));
    },
    drop: () => all.forEach((one) => one.cancel()),
  };
}

/** A preloader nobody has to wait for: a window blind that opens as the page gets ready, or as soon as somebody pulls the cord. */
export function RiseAndShine({ children, progress, cover = "screen", slats = 15, color = "#d9cdb8", label = "Loading", cord = "Pull to come in", onOpen, className, style, ref, ...props }: RiseAndShineProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const page = React.useRef<HTMLDivElement>(null);
  const blind = React.useRef<HTMLDivElement>(null);
  const pull = React.useRef<Pull | null>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const ready = useReady(page, progress);
  // Loose is anywhere in between: in somebody's hand, or on its way down.
  const [state, setState] = React.useState<"shut" | "loose" | "rising" | "up">("shut");
  const [pulled, setPulled] = React.useState(0);
  const [before, setBefore] = React.useState(ready);
  if (before !== ready) {
    setBefore(ready);
    if (ready === 0 && state === "up") setState("loose");
  }
  const awake = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  // Open slats let the page through. Pulling the cord turns them as well.
  const turn = state === "shut" ? ready : 1;

  const done = React.useEffectEvent(() => {
    setState("up");
    onOpen?.();
  });
  const letGo = (now: Pull) => {
    pull.current = now;
    now.lift?.run(-1.6).then(
      () => {
        // Somebody may have caught it on the way.
        if (pull.current !== now) return;
        now.lift?.drop();
        pull.current = null;
        setState("shut");
      },
      () => {},
    );
  };
  const comeDown = React.useEffectEvent((node: HTMLElement) => {
    if (pull.current) return;
    const moves = lift(node);
    moves.to(1);
    letGo({ y: 0, far: 0, lift: moves });
  });

  React.useEffect(() => {
    if (ready < 1 || state !== "shut") return;
    // A moment with the slats open, so that the light comes in before the blind goes up.
    const timer = setTimeout(() => setState((now) => (now === "shut" ? "rising" : now)), 450);
    return () => clearTimeout(timer);
  }, [ready, state]);

  React.useLayoutEffect(() => {
    const node = blind.current;
    if (!node || (state !== "rising" && state !== "loose")) return;
    if (calm()) {
      const fade = node.animate([{ opacity: state === "rising" ? 1 : 0 }, { opacity: state === "rising" ? 0 : 1 }], { duration: 200, fill: "both" });
      fade.finished.then(
        () => (state === "rising" ? done() : setState("shut")),
        () => {},
      );
      return () => fade.cancel();
    }
    if (state === "loose") return comeDown(node);
    const from = pull.current?.lift;
    const moves = from ?? lift(node);
    let live = true;
    const timer = setTimeout(() => moves.run(from ? 1.5 : 1).then(() => live && done(), () => {}), from ? 0 : 220);
    return () => {
      live = false;
      clearTimeout(timer);
      moves.drop();
      pull.current = null;
    };
  }, [state]);

  /** How far down the cord has to come to lift the blind all the way. */
  const reach = () => (blind.current?.clientHeight ?? 600) * 0.45;
  const loose = state === "shut" || state === "loose";
  const down = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button || !loose || calm()) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const moves = pull.current?.lift;
    moves?.to(moves.at());
    pull.current = { y: event.clientY - (moves ? moves.at() * reach() : 0), far: 0, lift: moves };
  };
  const move = (event: React.PointerEvent<HTMLButtonElement>) => {
    const now = pull.current;
    if (!now || !blind.current || !loose || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    now.far = Math.max(0, event.clientY - now.y);
    if (now.far < 4 && !now.lift) return;
    now.lift ??= lift(blind.current);
    now.lift.to(Math.min(0.96, now.far / reach()));
    setPulled(now.far);
    setState("loose");
  };
  const release = () => {
    const now = pull.current;
    if (!now || !loose) return;
    setPulled(0);
    if (!now.lift) pull.current = null;
    else if (now.far > 90 || ready === 1) setState("rising");
    else letGo(now);
  };

  return (
    <div ref={root} className={cn("relative", className)} style={{ "--tint": color, ...style } as React.CSSProperties} aria-busy={state !== "up"} {...props}>
      <style href="rise-and-shine" precedence="default">{`@keyframes rise-and-shine-late{to{opacity:0;visibility:hidden}}`}</style>
      <div ref={page} inert={awake && loose}>
        {children}
      </div>
      {state !== "up" && (
        <div
          ref={blind}
          // The room is dark until the slats open.
          style={{ "--now": `color-mix(in oklab, var(--slat), #20140a ${Math.round(46 * (1 - turn))}%)` } as React.CSSProperties}
          className={cn(
            "inset-0 z-50 touch-pan-y overflow-clip [perspective:1100px] [--slat:var(--tint)] dark:[--slat:color-mix(in_oklab,var(--tint)_34%,#14110d)]",
            cover === "screen" ? "fixed" : "absolute",
            // Without JavaScript nobody can pull the cord, so after a while it gives way.
            !awake && "[animation:rise-and-shine-late_.6s_10s_forwards]",
          )}
        >
          <div data-dawn aria-hidden className="absolute inset-0 bg-linear-to-t from-[#ffd9a0]/45 via-[#ffe9c9]/20 to-transparent dark:from-[#ffb35c]/20 dark:via-transparent" />
          {Array.from({ length: slats }, (_, i) => (
            <span
              key={i}
              data-slat
              aria-hidden
              style={{
                top: `${((i * 100) / slats).toFixed(3)}%`,
                height: `${(112 / slats).toFixed(3)}%`,
                transitionDelay: `${i * 14}ms`,
                transform: `rotateX(${(-7 + turn * 84).toFixed(1)}deg)`,
                backgroundColor: "var(--now)",
              }}
              className="absolute inset-x-0 transition-[transform,background-color] duration-500 ease-out motion-reduce:transition-none"
            >
              <span className="absolute inset-0 bg-linear-to-b from-black/35 via-white/15 via-30% to-black/15 dark:via-white/8 dark:to-black/30" />
              <span className="absolute inset-x-0 top-0 h-px bg-[#ffd9a0]/45" />
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#ffedcd] shadow-[0_0_12px_2px_rgb(255_208_138/0.55)] dark:bg-[#f7d9a8]" />
            </span>
          ))}
          {["12%", "50%", "88%"].map((left) => (
            <span key={left} data-string aria-hidden style={{ left }} className={cn("absolute inset-y-0 w-px origin-top bg-black/30 dark:bg-white/20", left === "50%" && "max-sm:hidden")} />
          ))}
          <span data-rail aria-hidden style={{ height: RAIL }} className="absolute inset-x-0 bottom-0 bg-(--now) shadow-[0_6px_16px_rgb(0_0_0/0.25)] transition-colors duration-500 motion-reduce:transition-none">
            <span className="absolute inset-0 bg-linear-to-b from-white/40 to-black/20 dark:from-white/14 dark:to-black/40" />
          </span>
          <span aria-hidden className="absolute inset-x-0 top-0 h-7 bg-(--now) shadow-[0_4px_12px_rgb(0_0_0/0.25)] transition-colors duration-500 motion-reduce:transition-none">
            <span className="absolute inset-0 bg-linear-to-b from-white/30 to-black/15 dark:from-white/10 dark:to-black/40" />
          </span>
          <button
            type="button"
            // A pull that was let go too soon is not a click. A key always is.
            onClick={(event) => loose && (!event.detail || !pull.current?.lift) && setState("rising")}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
            style={{ translate: `0 ${pulled}px` }}
            className={cn(
              "group absolute top-0 right-5 flex h-[46%] min-w-11 cursor-grab touch-none flex-col items-center justify-end outline-none active:cursor-grabbing sm:right-[4%]",
              !pulled && "transition-[translate] duration-500 ease-out motion-reduce:transition-none",
            )}
          >
            <span aria-hidden className="absolute bottom-9 h-[200%] w-0.5 rounded-full bg-[#6d6354] shadow-[1px_0_2px_rgb(0_0_0/0.3)] dark:bg-[#8f8370]" />
            <span className="relative rounded-xl bg-[#fffdf8] px-3.5 py-2 text-sm font-medium text-[#2b261e] shadow-[0_4px_14px_rgb(0_0_0/0.25)] group-hover:bg-white group-focus-visible:ring-3 group-focus-visible:ring-ring">{cord}</span>
          </button>
          <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ready * 100)} className="sr-only" />
        </div>
      )}
    </div>
  );
}
