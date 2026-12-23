"use client";

import * as React from "react";
import { MediaPauseIcon, MediaPlayIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface SpokenLine {
  /** The `name` of somebody in `people`. */
  who: string;
  /** Seconds from the start. */
  at: number;
  until: number;
  text: string;
  /** Makes it one of the things to take away: "Decision", "To do". */
  mark?: string;
}

export interface WhoSaidWhatProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** The recording. */
  src: string;
  /** How long it is, in seconds. */
  length: number;
  heading: string;
  people: { name: string; color?: string }[];
  lines: SpokenLine[];
  /** What the list of marked lines is called. */
  marksLabel?: string;
  rates?: number[];
}

const COLORS = ["#e0785c", "#2f9183", "#5d82c9", "#d29b33", "#b2608f", "#7d8a4a"];
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** When each word is said: a long word takes longer, and a comma is a breath. */
function timed(line: SpokenLine) {
  const words = line.text.split(" ");
  const weights = words.map((word) => word.length + 1 + (/[,.?!;:]$/.test(word) ? 3 : 0));
  const all = weights.reduce((sum, one) => sum + one, 0);
  return words.map((text, i) => {
    const [before, own] = [weights.slice(0, i).reduce((sum, one) => sum + one, 0), text.length];
    const at = line.at + ((line.until - line.at) * before) / all;
    return { text, at, until: at + ((line.until - line.at) * own) / all };
  });
}

/** A meeting you can read like a score. Pick a person, and you hear only them. */
export function WhoSaidWhat({ src, length, heading, people, lines, marksLabel = "What came out of it", rates = [1, 1.5, 2], className, ref, ...props }: WhoSaidWhatProps) {
  const root = React.useRef<HTMLElement>(null);
  const audio = React.useRef<HTMLAudioElement>(null);
  const slider = React.useRef<HTMLInputElement>(null);
  const script = React.useRef<HTMLOListElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [second, setSecond] = React.useState(0);
  const [spot, setSpot] = React.useState("");
  const [only, setOnly] = React.useState<string>();
  const [rate, setRate] = React.useState(rates[0]);
  const touched = React.useRef(0);
  React.useImperativeHandle(ref, () => root.current!);

  const spoken = React.useMemo(() => lines.map((line) => ({ ...line, words: timed(line) })), [lines]);
  const cast = people.map((one, i) => {
    const own = spoken.filter((line) => line.who === one.name);
    return { ...one, color: one.color ?? COLORS[i % COLORS.length], own, total: own.reduce((sum, line) => sum + line.until - line.at, 0) };
  });
  const tone = (who: string) => cast.find((one) => one.name === who)?.color;

  /** Puts the needle, the clock and the marked word at one moment. */
  const show = React.useCallback(
    (time: number) => {
      root.current?.style.setProperty("--at", `${(time / length) * 100}%`);
      if (slider.current) slider.current.value = String(time);
      setSecond(Math.floor(time));
      const line = spoken.findIndex((one) => time >= one.at && time < one.until);
      setSpot(line < 0 ? "" : `${line}.${spoken[line].words.findLastIndex((word) => time >= word.at)}`);
    },
    [spoken, length],
  );
  const go = (time: number, play?: boolean) => {
    const sound = audio.current!;
    sound.currentTime = time;
    show(time);
    if (play) sound.play().catch(() => setPlaying(false));
  };
  const listen = (name?: string) => {
    setOnly(name);
    // Between two of their lines? Then on to the next one.
    const own = lines.filter((line) => line.who === name);
    const time = audio.current!.currentTime;
    if (name && !own.some((line) => time >= line.at && time < line.until)) go((own.find((line) => line.at > time) ?? own[0])?.at ?? time);
  };

  React.useEffect(() => {
    if (!playing) return;
    const sound = audio.current!;
    let frame = 0;
    const tick = () => {
      const time = sound.currentTime;
      if (only && !lines.some((line) => line.who === only && time >= line.at - 0.05 && time < line.until + 0.12)) {
        const next = lines.find((line) => line.who === only && line.at > time);
        if (next) sound.currentTime = next.at;
        else sound.pause();
      }
      show(sound.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, only, lines, show]);

  const current = spot ? Number(spot.split(".")[0]) : -1;
  React.useEffect(() => {
    // The page follows along, unless somebody is reading elsewhere.
    const box = script.current!;
    const line = box.children[current] as HTMLElement | undefined;
    if (!playing || !line || Date.now() - touched.current < 5000) return;
    box.scrollTo({ top: line.offsetTop - box.clientHeight / 3, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [current, playing]);

  const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/60";
  const marks = spoken.filter((line) => line.mark);

  return (
    <section ref={root} className={cn("@container", className)} {...props}>
      <audio ref={audio} src={src} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => go(0)} />
      <header className="flex items-center gap-4">
        <button
          type="button"
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => {
            const sound = audio.current!;
            sound.playbackRate = rate;
            if (playing) sound.pause();
            else sound.play().catch(() => setPlaying(false));
          }}
          className={cn("grid size-13 shrink-0 place-items-center rounded-full bg-foreground text-background motion-safe:transition-transform motion-safe:active:scale-94", ring)}
        >
          {playing ? <MediaPauseIcon aria-hidden className="size-5.5" /> : <MediaPlayIcon aria-hidden className="size-5.5" />}
        </button>
        <div className="min-w-0 grow">
          <h2 className="text-lg leading-6 font-semibold tracking-tight text-balance @xl:text-xl @xl:leading-7">{heading}</h2>
          <p className="text-sm text-muted-foreground">
            {clock(second)} of {clock(length)}
          </p>
        </div>
        <button
          type="button"
          aria-label={`Speed, ${rate} times`}
          onClick={() => {
            const next = rates[(rates.indexOf(rate) + 1) % rates.length];
            setRate(next);
            audio.current!.playbackRate = next;
          }}
          className={cn("h-11 min-w-14 rounded-full bg-muted px-4 text-sm font-medium hover:bg-accent", ring)}
        >
          {rate}x
        </button>
      </header>

      <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 @2xl:gap-x-5">
        <div role="group" aria-label="Listen to one person" className="grid auto-rows-[2.75rem]">
          {cast.map((one) => (
            <button key={one.name} type="button" aria-pressed={only === one.name} onClick={() => listen(only === one.name ? undefined : one.name)} className={cn("-ml-2 flex items-center gap-2.5 rounded-lg px-2 text-left hover:bg-muted aria-pressed:bg-muted", ring)}>
              <span aria-hidden className={cn("size-2.5 rounded-full motion-safe:transition-transform", spoken[current]?.who === one.name && "scale-150")} style={{ backgroundColor: one.color }} />
              <span className={cn("grow font-medium", only && only !== one.name && "text-muted-foreground")}>{one.name}</span>
              <span className="text-sm text-muted-foreground">{clock(one.total)}</span>
            </button>
          ))}
        </div>
        <div className="relative has-focus-visible:rounded-lg has-focus-visible:ring-3 has-focus-visible:ring-ring/60">
          {cast.map((one) => (
            <div key={one.name} className="flex h-11 items-center border-t first:border-t-0">
              {/* Every word is a bar. Talk looks like talk. */}
              <svg aria-hidden viewBox={`0 0 ${length} 1`} preserveAspectRatio="none" className={cn("h-6 w-full motion-safe:transition-opacity", only && only !== one.name && "opacity-15")} style={{ color: one.color }}>
                <path fill="currentColor" d={one.own.flatMap((line) => line.words.map((word) => `M${word.at.toFixed(2)} 0h${(word.until - word.at).toFixed(2)}v1h-${(word.until - word.at).toFixed(2)}z`)).join("")} />
              </svg>
            </div>
          ))}
          <span aria-hidden className="pointer-events-none absolute -inset-y-1 left-(--at,0%) w-0.5 -translate-x-1/2 rounded-full bg-foreground before:absolute before:-top-1 before:left-1/2 before:size-2.5 before:-translate-x-1/2 before:rounded-full before:bg-foreground" />
          <input
            ref={slider}
            type="range"
            aria-label="Where in the meeting"
            aria-valuetext={`${clock(second)}${current >= 0 ? `, ${spoken[current].who} is talking` : ""}`}
            min={0}
            max={length}
            step={0.1}
            defaultValue={0}
            onChange={(event) => go(Number(event.target.value))}
            className="absolute inset-y-0 -left-2 m-0 h-full w-[calc(100%+1rem)] cursor-pointer opacity-0"
          />
        </div>
      </div>

      <div className="mt-7 grid gap-x-10 gap-y-7 @3xl:grid-cols-[minmax(0,1fr)_17rem]">
        <ol
          ref={script}
          onWheel={() => (touched.current = Date.now())}
          onTouchMove={() => (touched.current = Date.now())}
          className="relative -mx-3 max-h-96 overflow-y-auto overscroll-contain pb-10 [mask-image:linear-gradient(#000_calc(100%-2.5rem),transparent)]"
        >
          {spoken.map((line, i) => {
            const away = !!only && line.who !== only;
            return (
              <li key={line.at} inert={away} className={cn("grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-400", away ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]")}>
                <div className="min-h-0 overflow-hidden">
                  <div className={cn("grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-3 rounded-xl px-3 py-2 motion-safe:transition-colors", i === current && "bg-muted")}>
                    <div>
                      <p className="font-medium">{line.who}</p>
                      <button type="button" aria-label={`Play from ${clock(line.at)}`} onClick={() => go(line.at, true)} className={cn("-ml-1.5 flex h-6 items-center rounded-md px-1.5 text-sm text-foreground/65 hover:text-foreground hover:underline", ring)}>
                        {clock(line.at)}
                      </button>
                    </div>
                    <p
                      className="cursor-pointer text-pretty"
                      onClick={(event) => {
                        const { at } = (event.target as HTMLElement).dataset;
                        if (at && getSelection()?.isCollapsed) go(Number(at), true);
                      }}
                    >
                      {line.words.map((word, k) => (
                        <React.Fragment key={k}>
                          <span
                            data-at={word.at}
                            className="rounded-[0.25em] box-decoration-clone hover:underline"
                            style={spot === `${i}.${k}` ? { backgroundColor: `color-mix(in oklab, ${tone(line.who)} 38%, transparent)`, boxShadow: `0 0 0 0.12em color-mix(in oklab, ${tone(line.who)} 38%, transparent)` } : undefined}
                          >
                            {word.text}
                          </span>{" "}
                        </React.Fragment>
                      ))}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        {!!marks.length && (
          <div className="max-@3xl:order-first">
            <h3 className="text-sm text-muted-foreground">{marksLabel}</h3>
            <ul className="mt-1.5 -ml-3">
              {marks.map((line) => (
                <li key={line.at}>
                  <button type="button" onClick={() => go(line.at, true)} className={cn("w-full rounded-xl px-3 py-2 text-left hover:bg-muted", ring)}>
                    <span className="block text-sm font-semibold">
                      {line.mark}, {line.who}
                    </span>
                    <span className="block text-sm text-pretty text-foreground/75">{line.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
