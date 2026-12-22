"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, MediaPauseIcon, MediaPlayIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Story {
  name: string;
  /** Small round picture of whoever tells it. */
  face?: string;
  /** Small text next to the name, such as "2 h". */
  when?: string;
  frames: { src: string; alt: string; text?: React.ReactNode }[];
}

export interface StoryTimeProps extends Omit<React.ComponentProps<"section">, "children"> {
  stories: Story[];
  /** Seconds each picture stays. */
  seconds?: number;
  /** Starts over after the last one. */
  loop?: boolean;
  /** Runs each time a picture comes up. */
  onSee?: (story: Story, frame: number) => void;
}

/** Stories, the way thumbs already know them: tap for the next picture, hold to stop time, swipe for the next person. */
export function StoryTime({ ref, stories, seconds = 5, loop = true, onSee, "aria-label": label = "Stories", className, ...props }: StoryTimeProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const stage = React.useRef<HTMLDivElement>(null);
  const count = stories.length;
  const round = loop && count > 1;

  // Seats are numbered without end, so going around never has to run back through everyone.
  const [seat, setSeat] = React.useState(0);
  // Every seat remembers where it was, so coming back picks up at the same picture.
  const [places, setPlaces] = React.useState<Record<number, number>>({});
  const [runs, setRuns] = React.useState(0);
  const [stopped, setStopped] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const [away, setAway] = React.useState(true);
  // Someone going through it with a keyboard gets all the time they need.
  const [keys, setKeys] = React.useState(false);
  const [asked, setAsked] = React.useState(false);
  const of = (at: number) => stories[((at % count) + count) % count];
  const story = of(seat);
  const frame = places[seat] ?? 0;
  const running = !stopped && !held && !away && !keys;

  const move = (to: number) => {
    const next = round ? to : Math.max(0, Math.min(count - 1, to));
    stage.current?.style.setProperty("--at", String(next));
    if (next === seat) return false;
    setSeat(next);
    return true;
  };
  const step = (by: 1 | -1, user = true) => {
    setAsked(user);
    if (story.frames[frame + by]) return setPlaces({ ...places, [seat]: frame + by });
    // Someone who has told everything starts from the top the next time around.
    if (by > 0) setPlaces({ ...places, [seat]: 0 });
    if (move(seat + by)) return;
    if (loop || by < 0) return setRuns(runs + 1);
    setPlaces({ ...places, [seat]: frame });
    setStopped(true);
  };
  const done = React.useEffectEvent(() => step(1, false));
  const see = React.useEffectEvent(() => onSee?.(story, frame));

  const film = React.useRef<Animation[]>([]);
  React.useEffect(() => {
    see();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const card = stage.current?.querySelector("[data-on]");
    const bar = card?.querySelector("[data-bar]")?.animate({ transform: ["scaleX(0)", "scaleX(1)"] }, { duration: seconds * 1000, fill: "both" });
    // The camera leans in a little for as long as the picture is up.
    const lens = card?.querySelector("[data-shot]")?.animate({ scale: [1, 1.07] }, { duration: seconds * 1000 + 600, fill: "both" });
    if (!bar) return;
    bar.onfinish = () => done();
    film.current = [bar, lens!];
    film.current.forEach((one) => one.pause());
    return () => film.current.forEach((one) => one.cancel());
  }, [seat, frame, seconds, runs]);
  React.useEffect(() => {
    film.current.forEach((one) => (running ? one.playState !== "finished" && one.play() : one.pause()));
  }, [running, seat, frame, seconds, runs]);
  React.useEffect(() => {
    let near = false;
    const look = () => setAway(!near || document.hidden);
    const watch = new IntersectionObserver(([entry]) => ((near = entry.isIntersecting), look()), { threshold: 0.3 });
    watch.observe(root.current!);
    document.addEventListener("visibilitychange", look);
    return () => {
      watch.disconnect();
      document.removeEventListener("visibilitychange", look);
    };
  }, []);

  const touch = React.useRef({ id: -1, x: 0, time: 0, moved: false, long: false, timer: undefined as ReturnType<typeof setTimeout> | undefined });
  React.useEffect(() => {
    const now = touch.current;
    return () => clearTimeout(now.timer);
  }, []);
  const release = (event: React.PointerEvent, gone = false) => {
    const now = touch.current;
    if (now.id !== event.pointerId) return;
    clearTimeout(now.timer);
    now.id = -1;
    setHeld(false);
    if (!now.moved) return;
    delete stage.current!.dataset.drag;
    const by = (event.clientX - now.x) / stage.current!.offsetWidth;
    const fast = Math.abs(by) / Math.max(0.05, (event.timeStamp - now.time) / 1000) > 0.9;
    move(gone || Math.abs(by) < (fast ? 0.06 : 0.35) ? seat : seat - Math.sign(by));
  };

  const seats = [];
  for (let at = seat - 3; at <= seat + 3; at++) if (round || (at >= 0 && at < count)) seats.push(at);
  const side = "absolute inset-y-0 z-10 hidden w-[calc(50%-var(--card)/2)] items-center text-foreground transition-opacity duration-250 outline-none group-data-held/root:opacity-0 focus-visible:[&>span]:ring-3 focus-visible:[&>span]:ring-ring @2xl:flex";
  const knob = "grid size-12 place-items-center rounded-full bg-background/90 shadow-lg backdrop-blur-sm transition-[scale] group-hover/side:scale-108 motion-reduce:transition-none";

  return (
    <section
      ref={root}
      aria-label={label}
      data-held={held || undefined}
      onKeyDown={(event) => {
        setKeys(true);
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
      }}
      onFocus={(event) => setKeys(event.target.matches(":focus-visible"))}
      onBlur={() => setKeys(false)}
      className={cn("group/root @container relative w-full overflow-clip [--card:min(84cqw,21rem)]", className)}
      {...props}
    >
      <div
        ref={stage}
        className="group/stage relative mx-auto aspect-9/16 w-(--card) touch-pan-y select-none"
        style={{ "--at": seat } as React.CSSProperties}
        onPointerDown={(event) => {
          if (event.button || touch.current.id >= 0 || (event.target as Element).closest("[data-own]")) return;
          const now = touch.current;
          clearTimeout(now.timer);
          Object.assign(now, { id: event.pointerId, x: event.clientX, time: event.timeStamp, moved: false, long: false });
          now.timer = setTimeout(() => {
            now.long = true;
            setHeld(true);
          }, 200);
        }}
        onPointerMove={(event) => {
          const now = touch.current;
          if (now.id !== event.pointerId || count < 2) return;
          const by = event.clientX - now.x;
          if (!now.moved && Math.abs(by) > 9) {
            now.moved = true;
            now.x = event.clientX;
            clearTimeout(now.timer);
            setHeld(true);
            event.currentTarget.setPointerCapture(event.pointerId);
            event.currentTarget.dataset.drag = "";
          }
          if (!now.moved) return;
          let share = (event.clientX - now.x) / event.currentTarget.offsetWidth;
          // With nobody left on that side it only gives a little.
          if (!round && ((share > 0 && seat === 0) || (share < 0 && seat === count - 1))) share *= 0.2;
          event.currentTarget.style.setProperty("--at", String(seat - Math.max(-1, Math.min(1, share))));
        }}
        onPointerUp={(event) => release(event)}
        onPointerCancel={(event) => release(event, true)}
        onClickCapture={(event) => {
          const now = touch.current;
          // The end of a hold or a swipe is not a tap.
          if (event.detail && (now.moved || now.long)) event.stopPropagation();
          Object.assign(now, { moved: false, long: false });
        }}
        onContextMenu={(event) => held && event.preventDefault()}
      >
        {seats.map((at) => {
          const { name, face, when, frames } = of(at);
          const on = at === seat;
          const now = Math.min(places[at] ?? 0, frames.length - 1);
          return (
            <article
              key={at}
              inert={!on}
              data-on={on || undefined}
              aria-label={name}
              className="absolute inset-0 [transform:translateX(calc(var(--d)*101%))_scale(calc(1_-_var(--a)*.14))] overflow-clip rounded-3xl bg-neutral-900 text-white transition-transform duration-500 ease-[cubic-bezier(0.25,0.9,0.3,1)] group-data-drag/stage:transition-none motion-reduce:transition-none [&_[data-fade]]:transition-opacity [&_[data-fade]]:duration-400 group-data-drag/stage:[&_[data-fade]]:transition-none"
              // How far this seat is from the one in the middle, and the same without its sign.
              style={{ "--d": `calc(${at} - var(--at))`, "--a": "min(1, max(var(--d), -1 * var(--d)))" } as React.CSSProperties}
            >
              {frames.map(({ src, alt }, i) => {
                // The next picture is already there when it is asked for.
                if (i !== now && !(on && i === now + 1)) return null;
                return <img key={i} src={src} alt={i === now ? alt : ""} data-shot={i === now ? "" : undefined} draggable={false} className={cn("absolute inset-0 size-full object-cover", i !== now && "invisible")} />;
              })}
              <div data-fade="" className="absolute inset-0 opacity-[calc(1-var(--a))]">
                <div className="absolute inset-0 transition-opacity duration-250 group-data-held/root:opacity-0">
                  <div className="absolute inset-x-0 top-0 bg-linear-to-b from-black/60 to-transparent px-3.5 pt-3 pb-12">
                    <div aria-hidden className="flex gap-1">
                      {frames.map((_, i) => (
                        <span key={i} className="h-0.75 flex-1 overflow-clip rounded-full bg-white/40">
                          <span data-bar={i === now ? "" : undefined} className={cn("block size-full origin-left rounded-full bg-white", i > now && "scale-x-0")} />
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-2.5 pr-12">
                      {face && <img src={face} alt="" draggable={false} className="size-9 rounded-full object-cover ring-2 ring-white/80" />}
                      <p className="truncate font-semibold">{name}</p>
                      {when && <span className="text-sm opacity-85">{when}</span>}
                    </div>
                  </div>
                  {frames[now].text && (
                    <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 via-black/45 to-transparent px-5 pt-20 pb-6">
                      <p key={now} className="text-2xl leading-7.5 font-semibold tracking-tight text-balance transition-[opacity,translate] duration-400 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
                        {frames[now].text}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <div aria-hidden data-fade="" className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-3 bg-black/50 opacity-(--a)">
                {face && <img src={face} alt="" draggable={false} className="size-20 rounded-full object-cover ring-3 ring-white" />}
                <span className="text-lg font-semibold">{name}</span>
              </div>
            </article>
          );
        })}
        <button type="button" aria-label="Back" onClick={() => step(-1)} className="absolute inset-y-0 left-0 w-[34%] cursor-pointer rounded-l-3xl outline-none focus-visible:ring-3 focus-visible:ring-white focus-visible:ring-inset" />
        <button type="button" aria-label="Next" onClick={() => step(1)} className="absolute inset-y-0 right-0 w-[66%] cursor-pointer rounded-r-3xl outline-none focus-visible:ring-3 focus-visible:ring-white focus-visible:ring-inset" />
        <button
          type="button"
          data-own=""
          aria-label={stopped ? "Play" : "Pause"}
          onClick={() => setStopped(!stopped)}
          className="absolute top-5.5 right-2 grid size-11 place-items-center rounded-full text-white transition-opacity duration-250 outline-none group-data-held/root:opacity-0 focus-visible:ring-3 focus-visible:ring-white motion-reduce:hidden"
        >
          {stopped ? <MediaPlayIcon size={22} /> : <MediaPauseIcon size={22} />}
        </button>
      </div>
      {count > 1 && (
        <>
          <button type="button" aria-label={`Before: ${of(seat - 1).name}`} hidden={!round && seat === 0} onClick={() => move(seat - 1)} className={cn(side, "group/side left-0 justify-end pr-3 hidden:hidden")}>
            <span className={knob}>
              <ChevronLeftIcon size={22} />
            </span>
          </button>
          <button type="button" aria-label={`After: ${of(seat + 1).name}`} hidden={!round && seat === count - 1} onClick={() => move(seat + 1)} className={cn(side, "group/side right-0 pl-3 hidden:hidden")}>
            <span className={knob}>
              <ChevronRightIcon size={22} />
            </span>
          </button>
        </>
      )}
      <p aria-live={asked ? "polite" : "off"} className="sr-only">
        {story.name}, {frame + 1} of {story.frames.length}: {story.frames[frame].alt}
      </p>
    </section>
  );
}
