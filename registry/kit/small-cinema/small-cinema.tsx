"use client";

import * as React from "react";
import { FullScreenIcon, SubtitlesIcon, VolumeIcon, VolumeOffIcon } from "@healing-icons/react";
import { MediaPauseIcon, MediaPlayIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface CinemaChapter {
  /** Seconds from the start. The first one should be 0. */
  at: number;
  title: string;
}

export interface SmallCinemaProps extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  /** One file, or several formats with the best one first. */
  src: string | { src: string; type: string }[];
  title: string;
  poster?: string;
  chapters?: CinemaChapter[];
  /** A WebVTT file. The lines are drawn large, above the controls. */
  captions?: { src: string; label: string; lang: string };
  /** Shows captions from the start. */
  captionsOn?: boolean;
  /** Speed while a finger or the mouse button is held down on the picture. */
  holdSpeed?: number;
}

const clock = (time: number) => `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`;

/** Video player with chapters in the timeline and a moving preview. Hold the picture to go faster. */
export function SmallCinema({ ref, src, title, poster, chapters = [], captions, captionsOn = false, holdSpeed = 2, className, ...props }: SmallCinemaProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const film = React.useRef<HTMLVideoElement>(null);
  const peek = React.useRef<HTMLVideoElement>(null);
  const idle = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const press = React.useRef<{ timer: ReturnType<typeof setTimeout>; fast: boolean } | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const [begun, setBegun] = React.useState(false);
  const [time, setTime] = React.useState(0);
  const [length, setLength] = React.useState(0);
  const [loaded, setLoaded] = React.useState(0);
  const [muted, setMuted] = React.useState(false);
  const [awake, setAwake] = React.useState(true);
  const [fast, setFast] = React.useState(false);
  const [words, setWords] = React.useState(captionsOn);
  const [line, setLine] = React.useState("");
  const [aim, setAim] = React.useState<number | null>(null);
  const wanted = React.useRef(0);
  // The preview is a second copy of the film. It loads once someone reaches for the timeline.
  const [reached, setReached] = React.useState(false);
  const [sharp, setSharp] = React.useState(false);

  const sources = typeof src === "string" ? [{ src, type: undefined }] : src;
  const parts = (chapters.length ? chapters : [{ at: 0, title: "" }]).map((part, i, all) => ({ ...part, end: all[i + 1]?.at ?? length }));
  const partAt = (at: number) => parts.findLast((part) => part.at <= at) ?? parts[0];

  // The moving line is read on every frame while it plays. The browser's own event comes only four times a second.
  React.useEffect(() => {
    if (!playing) return;
    const node = film.current!;
    let frame = 0;
    const read = () => {
      setTime(node.currentTime);
      frame = requestAnimationFrame(read);
    };
    frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  React.useEffect(() => {
    const track = film.current!.textTracks[0];
    if (!track) return;
    track.mode = "hidden";
    const say = () => setLine(Array.from(track.activeCues ?? [], (cue) => (cue as VTTCue).text).join("\n"));
    track.addEventListener("cuechange", say);
    return () => track.removeEventListener("cuechange", say);
  }, [captions?.src]);
  React.useEffect(() => {
    // Metadata can arrive before the page is ready to listen.
    if (film.current!.readyState > 0) setLength(film.current!.duration);
    return () => {
      clearTimeout(idle.current);
      clearTimeout(press.current?.timer);
    };
  }, []);

  const wake = () => {
    setAwake(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setAwake(false), 2200);
  };
  const toggle = () => {
    const node = film.current!;
    if (node.paused) void node.play().catch(() => setPlaying(false));
    else node.pause();
    wake();
  };
  const seek = (to: number) => {
    const at = Math.max(0, Math.min(length, to));
    film.current!.currentTime = at;
    setTime(at);
    wake();
  };
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : root.current!.requestFullscreen?.());
  // One jump at a time. When a picture arrives and the pointer has moved on, it goes there next.
  const show = () => {
    const node = peek.current;
    if (node && node.readyState > 0 && !node.seeking && Math.abs(node.currentTime - wanted.current) > 0.1) node.currentTime = wanted.current;
  };
  const keys = (event: React.KeyboardEvent) => {
    const onButton = (event.target as Element).closest("button");
    const act: Record<string, () => void> = {
      " ": toggle,
      k: toggle,
      ArrowLeft: () => seek(time - 5),
      ArrowRight: () => seek(time + 5),
      m: () => setMuted(!muted),
      c: () => captions && setWords(!words),
      f: full,
    };
    if (event.metaKey || event.ctrlKey || event.altKey || !act[event.key] || (event.key === " " && onButton)) return;
    event.preventDefault();
    act[event.key]();
    wake();
  };
  const letGo = () => {
    clearTimeout(press.current?.timer);
    film.current!.playbackRate = 1;
    setFast(false);
  };

  const shown = awake || !playing || aim !== null;
  const button = "grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white/70 aria-pressed:bg-white/20";

  return (
    <div
      ref={root}
      role="region"
      aria-label={title}
      // Pressing the picture puts the keys to work.
      tabIndex={-1}
      onKeyDown={keys}
      onPointerMove={wake}
      onFocus={wake}
      className={cn("group/cinema @container relative aspect-video w-full overflow-hidden rounded-2xl bg-black text-white outline-none select-none [&:fullscreen]:rounded-none", playing && !shown && "cursor-none", className)}
      {...props}
    >
      <video
        ref={film}
        poster={poster}
        muted={muted}
        playsInline
        // Captions from another address need this. The film then has to allow it too.
        crossOrigin={captions?.src.startsWith("http") ? "anonymous" : undefined}
        preload="metadata"
        onPlay={() => {
          setPlaying(true);
          setBegun(true);
        }}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(event) => setLength(event.currentTarget.duration)}
        onDurationChange={(event) => setLength(event.currentTarget.duration)}
        onSeeked={(event) => setTime(event.currentTarget.currentTime)}
        onProgress={(event) => {
          const { buffered } = event.currentTarget;
          if (buffered.length) setLoaded(buffered.end(buffered.length - 1));
        }}
        onPointerDown={(event) => {
          if (event.button) return;
          letGo();
          press.current = {
            fast: false,
            timer: setTimeout(() => {
              if (film.current!.paused) return;
              press.current!.fast = true;
              film.current!.playbackRate = holdSpeed;
              setFast(true);
            }, 350),
          };
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onPointerLeave={letGo}
        onContextMenu={(event) => press.current?.fast && event.preventDefault()}
        onClick={() => {
          if (!press.current?.fast) toggle();
        }}
        className="size-full touch-manipulation object-contain [-webkit-touch-callout:none]"
      >
        {sources.map((one) => (
          <source key={one.src} src={one.src} type={one.type} />
        ))}
        {captions && <track kind="captions" src={captions.src} label={captions.label} srcLang={captions.lang} />}
      </video>

      {!begun && (
        <button type="button" aria-label={`Play ${title}`}
          onClick={() => {
            toggle();
            root.current!.focus({ preventScroll: true });
          }}
          className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-white text-black @lg:size-18 shadow-xl transition-transform duration-200 outline-none hover:scale-106 focus-visible:ring-4 focus-visible:ring-white/60 motion-reduce:transition-none">
          <MediaPlayIcon className="size-6 @lg:size-7.5" />
        </button>
      )}
      <p aria-hidden className={cn("pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-sm font-medium transition-opacity duration-150", !fast && "opacity-0")}>
        {holdSpeed}x
      </p>

      <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent px-4 pt-20 pb-2 transition-opacity duration-300 motion-reduce:transition-none", !shown && "opacity-0 has-focus-visible:opacity-100")}>
        {words && line && <p className={cn("mx-auto mb-3 w-fit max-w-[34ch] rounded-lg bg-black/75 px-3 py-1 text-center text-lg leading-snug text-balance whitespace-pre-line max-sm:text-base", aim !== null && "invisible")}>{line}</p>}
        <div
          className="pointer-events-auto relative flex h-6 touch-none items-center gap-[3px]"
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const at = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)) * length;
            setAim(at);
            wanted.current = at;
            show();
          }}
          onPointerEnter={() => setReached(true)}
          onPointerLeave={() => setAim(null)}
        >
          {parts.map((part) => (
            <span key={part.at} aria-hidden className={cn("relative h-1 overflow-hidden rounded-full bg-white/30 transition-[height] duration-150 motion-reduce:transition-none", aim !== null && partAt(aim).at === part.at && "h-2")} style={{ flex: Math.max(0.001, part.end - part.at) }}>
              {[
                { to: loaded, look: "bg-white/30" },
                { to: time, look: "bg-white" },
              ].map(({ to, look }) => (
                <span key={look} className={cn("absolute inset-0 origin-left", look)} style={{ transform: `scaleX(${Math.max(0, Math.min(1, (to - part.at) / (part.end - part.at || 1)))})` }} />
              ))}
            </span>
          ))}
          <span aria-hidden className="absolute size-3.5 -translate-x-1/2 rounded-full bg-white shadow-md" style={{ left: `${(time / (length || 1)) * 100}%` }} />
          <input
            type="range"
            min={0}
            max={length || 1}
            step={0.1}
            value={time}
            aria-label="Time"
            aria-valuetext={`${clock(time)} of ${clock(length)}${chapters.length ? `, ${partAt(time).title}` : ""}`}
            onChange={(event) => seek(Number(event.target.value))}
            className="absolute inset-x-0 -inset-y-2 m-0 cursor-pointer opacity-0"
          />
          {reached && length > 0 && (
            <span aria-hidden className={cn("pointer-events-none absolute bottom-7 w-40 overflow-hidden rounded-lg bg-black text-center text-xs shadow-xl ring-1 ring-white/25 transition-opacity duration-150 max-sm:w-32", aim === null && "opacity-0")} style={{ left: `clamp(0px, calc(${((aim ?? 0) / length) * 100}% - 5rem), calc(100% - 10rem))` }}>
              <video
                ref={peek}
                muted
                playsInline
                preload="metadata"
                tabIndex={-1}
                onLoadedMetadata={show}
                onSeeked={() => {
                  setSharp(true);
                  show();
                }}
                className={cn("aspect-video w-full object-cover transition-opacity duration-150", !sharp && "opacity-0")}
              >
                {sources.map((one) => (
                  <source key={one.src} src={one.src} type={one.type} />
                ))}
              </video>
              <span className="block truncate px-2 py-1.5">
                {clock(aim ?? 0)} {partAt(aim ?? 0).title}
              </span>
            </span>
          )}
        </div>
        <div className="pointer-events-auto -mx-2.5 flex items-center">
          <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={toggle} className={button}>
            {playing ? <MediaPauseIcon size={20} /> : <MediaPlayIcon size={20} />}
          </button>
          <button type="button" aria-label="Mute" aria-pressed={muted} onClick={() => setMuted(!muted)} className={button}>
            {muted ? <VolumeOffIcon size={20} /> : <VolumeIcon size={20} />}
          </button>
          <p className="min-w-0 flex-1 truncate px-2 text-sm">
            {clock(time)} <span className="text-white/75">/ {clock(length)}</span>
            {chapters.length > 0 && <span className="ml-3 max-sm:hidden">{partAt(time).title}</span>}
          </p>
          {captions && (
            <button type="button" aria-label="Captions" aria-pressed={words} onClick={() => setWords(!words)} className={button}>
              <SubtitlesIcon size={20} />
            </button>
          )}
          <button type="button" aria-label="Full screen" onClick={full} className={button}>
            <FullScreenIcon size={20} />
          </button>
        </div>
      </div>
      {words && line && !shown && <p className="pointer-events-none absolute inset-x-4 bottom-5 mx-auto w-fit max-w-[34ch] rounded-lg bg-black/75 px-3 py-1 text-center text-lg leading-snug text-balance whitespace-pre-line max-sm:text-base">{line}</p>}
    </div>
  );
}
