"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FilmNote {
  title: string;
  text?: React.ReactNode;
  /** Where in the film it comes up, and where it leaves again. 0 is the first picture, 1 the last. */
  from: number;
  to: number;
  /** Which part of a wide screen is free at that moment. On a narrow one the words sit below the film. */
  place?: "left" | "right" | "low left" | "low right";
  /** White words, for a dark moment in the film. */
  light?: boolean;
}

export interface FrameByFrameProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  /** One film, or the same film in a few formats. Encode it with a keyframe every few pictures, so any of them is quick to reach. */
  src: string | { src: string; type: string }[];
  /** The first picture, to have something there while the film loads. */
  poster?: string;
  /** What happens in the film, for people who cannot see it. */
  alt: string;
  /** Stands next to the first picture. */
  title: React.ReactNode;
  text?: React.ReactNode;
  notes?: FilmNote[];
  /** Screens of scrolling from the first picture to the last. */
  screens?: number;
  /** Seconds the film takes to catch up with your hand. 0 follows at once. */
  glide?: number;
}

const places = {
  left: "motion-safe:@4xl:top-1/2 motion-safe:@4xl:left-[4cqw] motion-safe:@4xl:-translate-y-1/2",
  right: "motion-safe:@4xl:top-1/2 motion-safe:@4xl:right-[6cqw] motion-safe:@4xl:-translate-y-1/2",
  "low left": "motion-safe:@4xl:bottom-[12svh] motion-safe:@4xl:left-[4cqw]",
  "low right": "motion-safe:@4xl:right-[6cqw] motion-safe:@4xl:bottom-[12svh]",
};

/** A film that runs on the scroll wheel. Forward, back, or stopped halfway to read what is written next to it. */
export function FrameByFrame({ ref, src, poster, alt, title, text, notes = [], screens = 5, glide = 0.35, className, style, ...props }: FrameByFrameProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const stage = React.useRef<HTMLDivElement>(null);
  const video = React.useRef<HTMLVideoElement>(null);
  const marks = React.useRef<HTMLDivElement>(null);
  const [now, setNow] = React.useState({ note: -1, start: true, light: false });
  const files = JSON.stringify(typeof src === "string" ? [{ src, type: "" }] : src);
  // The last picture, and then the one that goes with each note.
  const stills = JSON.stringify([1, ...notes.map((note) => (note.from + note.to) / 2)]);

  const tell = React.useEffectEvent((at: number) => {
    const note = notes.findIndex((one) => at >= one.from && at <= one.to);
    const start = at < Math.min(0.06, notes[0]?.from ?? 1);
    // Between two notes the buttons keep the color of the last one, or take the next one's if it is close.
    const light = Boolean(notes.findLast((one) => at >= one.from - 0.04)?.light);
    if (note !== now.note || start !== now.start || light !== now.light) setNow({ note, start, light });
  });

  React.useEffect(() => {
    const [node, pane, film] = [root.current!, stage.current!, video.current!];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = new AbortController();
    let [at, to, frame, last, near, url] = [0, 0, 0, 0, false, ""];

    const time = (part: number) => part * Math.max(0, film.duration - 0.04);
    // One picture at a time: the next one is asked for when the last one has arrived, so a fast hand never builds up a queue.
    const show = () => {
      if (!film.duration || film.seeking || calm.matches) return;
      if (Math.abs(film.currentTime - time(at)) > 0.008) film.currentTime = time(at);
    };
    // People who asked for less motion get the film as a row of pictures.
    const album = async () => {
      if (!film.duration || !calm.matches) return;
      const sheets = node.querySelectorAll("canvas");
      for (const [i, part] of (JSON.parse(stills) as number[]).entries()) {
        await new Promise((done) => {
          film.addEventListener("seeked", done, { once: true, signal: stop.signal });
          film.currentTime = time(part);
        });
        if (stop.signal.aborted || !calm.matches || !sheets[i]) return;
        [sheets[i].width, sheets[i].height] = [film.videoWidth, film.videoHeight];
        sheets[i].getContext("2d")?.drawImage(film, 0, 0);
      }
    };
    const tick = (stamp: number) => {
      at += (to - at) * (glide ? 1 - Math.exp((Math.max(-64, last - stamp) / glide) * 0.003) : 1);
      last = stamp;
      if (Math.abs(to - at) < 0.0004) at = to;
      show();
      tell(at);
      frame = at === to ? 0 : requestAnimationFrame(tick);
    };
    const look = () => {
      if (!near || calm.matches) return;
      const [track, view] = [node.getBoundingClientRect(), pane.getBoundingClientRect()];
      // How far the pane has slid down inside the section is how far along the film is, whatever it is that scrolls.
      to = Math.max(0, Math.min(1, (view.top - track.top) / Math.max(1, track.height - view.height)));
      if (frame || to === at) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const load = async () => {
      const list: { src: string; type: string }[] = JSON.parse(files);
      const pick = list.find((one) => one.type && film.canPlayType(one.type)) ?? list[0];
      try {
        // All of it up front. Then no picture ever has to wait for the network.
        const answer = await fetch(pick.src, { signal: stop.signal });
        if (!answer.ok) throw new Error();
        const data = await answer.blob();
        if (stop.signal.aborted) return;
        url = URL.createObjectURL(data);
        film.onerror = () => ((film.onerror = null), (film.src = pick.src));
        film.src = url;
      } catch {
        if (!stop.signal.aborted) film.src = pick.src;
      }
    };
    const begin = () => {
      show();
      void album();
    };
    // Some phones show no picture until a film has played for a moment, and only after a touch.
    const wake = () => void film.play().then(() => film.pause(), () => {});
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !film.src) void load();
        near = entry.isIntersecting;
        look();
      },
      { rootMargin: "80% 0px" },
    );
    watch.observe(node);
    film.addEventListener("loadeddata", begin, { signal: stop.signal });
    film.addEventListener("seeked", show, { signal: stop.signal });
    calm.addEventListener("change", begin, { signal: stop.signal });
    document.addEventListener("scroll", look, { capture: true, passive: true, signal: stop.signal });
    window.addEventListener("resize", look, { signal: stop.signal });
    document.addEventListener("touchstart", wake, { once: true, passive: true, signal: stop.signal });
    return () => {
      stop.abort();
      cancelAnimationFrame(frame);
      watch.disconnect();
      film.onerror = null;
      film.removeAttribute("src");
      film.load();
      if (url) URL.revokeObjectURL(url);
    };
  }, [files, glide, stills]);

  const go = (i: number) => marks.current?.children[i]?.scrollIntoView({ behavior: "smooth", block: "start" });
  const words = "motion-safe:absolute motion-safe:inset-x-5 motion-safe:top-7 motion-safe:transition-[opacity,translate] motion-safe:duration-500 motion-safe:ease-out motion-safe:@4xl:inset-auto";
  const away = "motion-safe:pointer-events-none motion-safe:opacity-0";

  return (
    <section ref={root} className={cn("@container relative motion-safe:h-[calc(var(--screens)*100svh+100svh)]", className)} style={{ "--screens": screens, ...style } as React.CSSProperties} {...props}>
      <div ref={stage} data-light={now.light || undefined} className="group bg-background motion-safe:sticky motion-safe:top-0 motion-safe:flex motion-safe:h-svh motion-safe:flex-col motion-safe:overflow-clip">
        <div
          className="relative overflow-clip bg-cover bg-center motion-safe:min-h-0 motion-safe:flex-1 motion-safe:@4xl:absolute motion-safe:@4xl:inset-0 motion-reduce:aspect-4/3 motion-reduce:max-h-[80svh] motion-reduce:w-full"
          style={{ backgroundImage: poster && `url("${poster}")` }}
        >
          <video ref={video} muted playsInline preload="auto" aria-hidden tabIndex={-1} className="absolute inset-0 size-full object-cover motion-reduce:invisible" />
          <canvas aria-hidden width={8} height={5} className="absolute inset-0 size-full object-cover motion-safe:hidden" />
          <p className="sr-only">{alt}</p>
        </div>
        <div className="motion-safe:relative motion-safe:h-62 motion-safe:shrink-0 motion-safe:@4xl:pointer-events-none motion-safe:@4xl:absolute motion-safe:@4xl:inset-0 motion-safe:@4xl:h-auto motion-reduce:grid motion-reduce:gap-x-6 motion-reduce:gap-y-10 motion-reduce:p-5 @2xl:motion-reduce:grid-cols-2 @2xl:motion-reduce:p-10">
          <div className={cn(words, places.left, "motion-safe:@4xl:w-[31cqw] motion-safe:@4xl:text-neutral-950 motion-reduce:col-span-full", !now.start && cn(away, "motion-safe:-translate-y-4 motion-safe:@4xl:-translate-y-[60%]"))}>
            <h2 className="text-4xl leading-none font-semibold tracking-tight text-balance @4xl:text-[clamp(3rem,5.4cqw,5.5rem)]">{title}</h2>
            {text && <p className="mt-4 text-lg text-pretty @4xl:mt-6 @4xl:text-xl">{text}</p>}
          </div>
          {notes.map((note, i) => (
            <div
              key={i}
              // Someone tabbing to a link in a note that has not come up yet gets taken there.
              onFocus={() => now.note !== i && go(i)}
              className={cn(
                words,
                places[note.place ?? "left"],
                "motion-safe:@4xl:pointer-events-auto motion-safe:@4xl:w-[24cqw] motion-safe:@4xl:max-w-90",
                note.light ? "motion-safe:@4xl:text-white" : "motion-safe:@4xl:text-neutral-950",
                now.note !== i && cn(away, "motion-safe:@4xl:pointer-events-none"),
              )}
            >
              <canvas aria-hidden width={8} height={5} className="mb-4 h-auto w-full rounded-2xl bg-muted motion-safe:hidden" />
              <h3 className="text-3xl leading-8.5 font-semibold tracking-tight text-balance @4xl:text-4xl @4xl:leading-10">{note.title}</h3>
              {note.text && <div className="mt-3 text-base leading-6.5 text-pretty @4xl:text-lg @4xl:leading-7">{note.text}</div>}
            </div>
          ))}
        </div>
        {notes.length > 1 && (
          <div className="absolute bottom-3 left-2 flex motion-reduce:hidden @4xl:top-1/2 @4xl:right-3 @4xl:bottom-auto @4xl:left-auto @4xl:-translate-y-1/2 @4xl:flex-col @4xl:text-neutral-950 @4xl:transition-colors @4xl:duration-500 @4xl:group-data-light:text-white">
            {notes.map((note, i) => (
              <button key={i} type="button" aria-label={`Go to: ${note.title}`} aria-current={now.note === i || undefined} onClick={() => go(i)} className="group/mark grid size-9 place-items-center rounded-full outline-current focus-visible:outline-2">
                <span className="h-0.75 w-4 rounded-full bg-current opacity-35 transition-[width,opacity] duration-300 group-hover/mark:opacity-100 group-aria-current/mark:w-7 group-aria-current/mark:opacity-100" />
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Where the page has to stand for each note. */}
      <div ref={marks} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bottom-[100svh] motion-reduce:hidden">
        {notes.map((note, i) => (
          <span key={i} className="absolute h-svh w-px" style={{ top: `${((note.from + Math.min(1, note.to)) / 2) * 100}%` }} />
        ))}
      </div>
    </section>
  );
}
