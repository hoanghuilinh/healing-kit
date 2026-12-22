"use client";

import * as React from "react";
import { MediaPauseIcon, MediaPlayIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface WavePlayerProps extends Omit<React.ComponentProps<"div">, "title"> {
  src: string;
  title: string;
  /** Second line, such as who made it. */
  text?: string;
  /** Square picture at the start. */
  cover?: string;
  /** Loudness from 0 to 1, evenly spaced. Leave out and it is read from the file. */
  peaks?: number[];
  /** Width of one bar and its gap, in pixels. */
  bar?: number;
  /** Height of the wave, in pixels. */
  height?: number;
  /** Speeds the button goes through. */
  speeds?: number[];
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const near = (list: number[], at: number) => list[Math.min(list.length - 1, Math.max(0, at))] ?? 0;

/** Audio player that shows the shape of the sound. Drag the wave to scrub. Only one plays at a time. */
export function WavePlayer({ src, title, text, cover, peaks: given, bar = 5, height = 56, speeds = [1, 1.5, 2], className, ...props }: WavePlayerProps) {
  const audio = React.useRef<HTMLAudioElement>(null);
  const wave = React.useRef<HTMLDivElement>(null);
  const [read, setRead] = React.useState<number[] | null>(null);
  const [count, setCount] = React.useState(48);
  const [length, setLength] = React.useState(0);
  const [time, setTime] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [speed, setSpeed] = React.useState(0);
  const [hover, setHover] = React.useState<number | null>(null);
  const peaks = given ?? read;

  // Read the file once, when it comes near the screen. Without permission to read it, the wave stays flat and it still plays.
  React.useEffect(() => {
    const node = wave.current!;
    const resize = new ResizeObserver(() => setCount(Math.max(12, Math.floor(node.clientWidth / bar))));
    resize.observe(node);
    if (given) return () => resize.disconnect();
    const stop = new AbortController();
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        fetch(src, { signal: stop.signal })
          .then((answer) => answer.arrayBuffer())
          .then((file) => new OfflineAudioContext(1, 1, 22050).decodeAudioData(file))
          .then((sound) => {
            const data = sound.getChannelData(0);
            const step = data.length / 240;
            const loud = Array.from({ length: 240 }, (_, i) => {
              let sum = 0;
              for (let at = Math.floor(i * step); at < (i + 1) * step; at += 4) sum += data[at] ** 2;
              return Math.sqrt(sum / (step / 4));
            });
            const top = Math.max(...loud, 0.001);
            if (!stop.signal.aborted) setRead(loud.map((value) => value / top));
          })
          .catch(() => {});
      },
      { rootMargin: "200px" },
    );
    watch.observe(node);
    return () => {
      stop.abort();
      watch.disconnect();
      resize.disconnect();
    };
  }, [src, given, bar]);

  // The file can be ready before this code is.
  React.useEffect(() => {
    const player = audio.current!;
    if (player.readyState > 0) setLength(player.duration);
    if (player.error) setFailed(true);
  }, [src]);

  // The browser reports the time a few times a second. The wave should move every frame.
  React.useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      setTime(audio.current?.currentTime ?? 0);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const toggle = () => {
    const player = audio.current!;
    if (!player.paused) return player.pause();
    document.querySelectorAll<HTMLAudioElement>("audio[data-wave]").forEach((other) => other !== player && other.pause());
    player.play().catch(() => setFailed(true));
  };
  const seek = (to: number) => {
    const next = Math.min(length, Math.max(0, to));
    audio.current!.currentTime = next;
    setTime(next);
  };
  const at = (event: React.PointerEvent) => {
    const box = wave.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
  };

  const done = length ? time / length : 0;
  const bars = Array.from({ length: count }, (_, i) => {
    if (!peaks) return 0.12;
    const [from, to] = [(i / count) * peaks.length, ((i + 1) / count) * peaks.length];
    let most = near(peaks, Math.floor(from));
    for (let k = Math.ceil(from); k < to; k++) most = Math.max(most, near(peaks, k));
    return Math.max(0.08, most);
  });
  const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <div role="group" aria-label={title} className={cn("flex w-full items-center gap-4 rounded-3xl border bg-card p-4 text-card-foreground", className)} {...props}>
      <audio
        ref={audio}
        data-wave=""
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => setLength(event.currentTarget.duration)}
        onDurationChange={(event) => setLength(event.currentTarget.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => seek(0)}
        onError={() => setFailed(true)}
      />
      {cover && <img src={cover} alt="" className="size-24 shrink-0 rounded-xl object-cover max-sm:hidden" />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <button type="button" onClick={toggle} disabled={failed} aria-label={playing ? "Pause" : "Play"} className={cn("grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-[scale] duration-150 hover:bg-primary/90 active:scale-94 disabled:opacity-40 motion-reduce:transition-none", focus)}>
            {playing ? <MediaPauseIcon size={20} /> : <MediaPlayIcon size={20} />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{title}</p>
            <p className="truncate text-sm text-muted-foreground">{failed ? "This file could not be played" : text}</p>
          </div>
          {speeds.length > 1 && (
            <button
              type="button"
              aria-label={`Speed ${speeds[speed]}×`}
              onClick={() => {
                const next = (speed + 1) % speeds.length;
                setSpeed(next);
                audio.current!.playbackRate = speeds[next];
              }}
              className={cn("h-11 min-w-13 rounded-full px-2 text-sm font-medium text-muted-foreground tabular-nums hover:bg-accent hover:text-accent-foreground", focus)}
            >
              {speeds[speed]}×
            </button>
          )}
        </div>
        <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
          <span className="w-8">{clock(time)}</span>
          <div
            ref={wave}
            role="slider"
            tabIndex={0}
            aria-label="Position"
            aria-valuemin={0}
            aria-valuemax={Math.round(length)}
            aria-valuenow={Math.round(time)}
            aria-valuetext={`${clock(time)} of ${clock(length)}`}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              seek(at(event) * length);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) seek(at(event) * length);
              else if (event.pointerType === "mouse") setHover(at(event));
            }}
            onPointerLeave={() => setHover(null)}
            onKeyDown={(event) => {
              const to: Record<string, number> = { ArrowRight: time + 5, ArrowUp: time + 5, ArrowLeft: time - 5, ArrowDown: time - 5, PageUp: time + 15, PageDown: time - 15, Home: 0, End: length };
              if (event.key === " ") toggle();
              else if (event.key in to) seek(to[event.key]);
              else return;
              event.preventDefault();
            }}
            className={cn("relative flex flex-1 cursor-pointer touch-none items-center justify-between rounded-md select-none", focus)}
            style={{ height }}
          >
            {bars.map((loud, i) => {
              const middle = (i + 0.5) / count;
              // Bars just behind the playhead stand a little taller, like a needle passing under them.
              const lift = playing ? Math.max(0, 1 - Math.abs(middle - done) * count * 0.28) * 0.22 : 0;
              const ahead = hover !== null && middle > Math.min(done, hover) && middle < Math.max(done, hover);
              return (
                <span
                  key={i}
                  aria-hidden
                  className={cn("block w-[3px] rounded-full transition-[height] duration-500 ease-out motion-reduce:transition-none", middle <= done ? "bg-primary" : "bg-foreground/22", ahead && "bg-foreground/45", !!lift && "duration-75")}
                  style={{ height: `${Math.min(1, loud + lift) * 100}%`, transitionDelay: playing ? undefined : `${i * 4}ms` }}
                />
              );
            })}
            {hover !== null && !!length && (
              <span aria-hidden className="pointer-events-none absolute -top-5 -translate-x-1/2 rounded-md bg-foreground px-1.5 py-0.5 text-background" style={{ left: `${hover * 100}%` }}>
                {clock(hover * length)}
              </span>
            )}
          </div>
          <span className="w-8 text-right">{clock(length)}</span>
        </div>
      </div>
    </div>
  );
}
