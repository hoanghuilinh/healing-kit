"use client";

import * as React from "react";
import { MediaPauseIcon, MediaPlayIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface FeatureLoopItem {
  title: string;
  text: string;
  /** What the stage shows. Live components work here. */
  content: React.ReactNode;
}

export interface FeatureLoopProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: React.ReactNode;
  text?: React.ReactNode;
  items: FeatureLoopItem[];
  /** Seconds on each one before it moves on. */
  seconds?: number;
  /** Which side the stage sits on when there is room. */
  stage?: "left" | "right";
}

/** Features that take turns on one stage. It waits while someone looks closer, and stops for good once they choose. */
export function FeatureLoop({ ref, title, text, items, seconds = 6, stage = "right", className, ...props }: FeatureLoopProps) {
  const id = React.useId();
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [at, setAt] = React.useState(0);
  const [playing, setPlaying] = React.useState(true);
  const [seen, setSeen] = React.useState(false);
  const [near, setNear] = React.useState(false);
  const line = React.useRef<HTMLSpanElement>(null);
  const clock = React.useRef<Animation | null>(null);

  // People who ask for less motion get a still section, and can still press play.
  React.useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => calm.matches && setPlaying(false);
    stop();
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.4 });
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, []);

  // The line that fills up is the clock: what you see is exactly how long is left.
  React.useEffect(() => {
    if (!playing || !line.current) return;
    const run = line.current.animate([{ scale: "0 1" }, { scale: "1 1" }], { duration: seconds * 1000, fill: "both" });
    run.onfinish = () => setAt((now) => (now + 1) % items.length);
    clock.current = run;
    return () => run.cancel();
  }, [at, playing, seconds, items.length]);

  const waiting = !seen || near;
  React.useEffect(() => {
    if (waiting) clock.current?.pause();
    else clock.current?.play();
  }, [waiting, at, playing, seconds]);

  const choose = (next: number) => {
    setPlaying(false);
    setAt(next);
  };
  const keys = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: items.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + items.length) % items.length;
    choose(next);
    document.getElementById(`${id}tab${next}`)?.focus();
  };

  return (
    <section
      ref={root}
      aria-labelledby={`${id}title`}
      className={cn("@container/loop w-full", className)}
      onPointerEnter={(event) => event.pointerType === "mouse" && setNear(true)}
      onPointerLeave={() => setNear(false)}
      onFocus={(event) => event.target.matches(":focus-visible") && setNear(true)}
      onBlur={() => setNear(false)}
      {...props}
    >
      <div className="grid gap-8 @4xl/loop:grid-cols-12 @4xl/loop:grid-rows-[auto_1fr] @4xl/loop:gap-x-12">
        <div className={cn("@4xl/loop:col-span-5 @4xl/loop:row-start-1", stage === "left" && "@4xl/loop:col-start-8")}>
          <h2 id={`${id}title`} className="text-3xl font-semibold tracking-tight text-balance @4xl/loop:text-4xl">
            {title}
          </h2>
          {text && <p className="mt-3 max-w-prose leading-7 text-pretty text-muted-foreground">{text}</p>}
        </div>
        <div className={cn("grid overflow-hidden rounded-3xl bg-muted @4xl/loop:col-span-7 @4xl/loop:row-span-2 @4xl/loop:row-start-1", stage === "left" && "@4xl/loop:col-start-1")}>
          {items.map((item, i) => (
            <div
              key={item.title}
              id={`${id}panel${i}`}
              role="tabpanel"
              aria-labelledby={`${id}tab${i}`}
              inert={i !== at}
              className={cn(
                "[grid-area:1/1] transition-[opacity,translate,scale,visibility] duration-600 ease-[cubic-bezier(0.3,0.9,0.2,1)] motion-reduce:transition-none",
                i !== at && "invisible scale-97 opacity-0",
                i < at && "-translate-y-8",
                i > at && "translate-y-8",
              )}
            >
              {item.content}
            </div>
          ))}
        </div>
        <div className={cn("@4xl/loop:col-span-5 @4xl/loop:row-start-2", stage === "left" && "@4xl/loop:col-start-8")}>
          <div role="tablist" aria-orientation="vertical" aria-labelledby={`${id}title`} onKeyDown={keys}>
            {items.map((item, i) => (
              <button
                key={item.title}
                id={`${id}tab${i}`}
                type="button"
                role="tab"
                aria-selected={i === at}
                aria-controls={`${id}panel${i}`}
                aria-label={item.title}
                aria-describedby={i === at ? `${id}text${i}` : undefined}
                tabIndex={i === at ? 0 : -1}
                onClick={() => choose(i)}
                className="group relative block w-full rounded-lg py-3.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="text-lg font-medium text-muted-foreground transition-colors duration-200 group-hover:text-foreground group-aria-selected:text-foreground">{item.title}</span>
                <span className={cn("grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.3,0.9,0.2,1)] motion-reduce:transition-none", i === at ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                  <span id={`${id}text${i}`} className="overflow-hidden leading-6.5 text-pretty text-muted-foreground">
                    <span className="block pt-1.5">{item.text}</span>
                  </span>
                </span>
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-border">
                  {i === at && <span ref={line} className="absolute inset-x-0 -top-px h-0.5 origin-left bg-foreground" />}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            className="mt-3 -ml-3 flex h-11 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {playing ? <MediaPauseIcon size={16} /> : <MediaPlayIcon size={16} />}
            {playing ? "Pause" : "Play"}
          </button>
        </div>
      </div>
    </section>
  );
}
