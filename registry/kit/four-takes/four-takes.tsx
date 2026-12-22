"use client";

import * as React from "react";
import { ArrowRotateClockwiseIcon, DownloadIcon, LayersPlusIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Take {
  id: string;
  /** The picture so far. It is shown out of focus until it is done. */
  src?: string;
  alt: string;
  /** From 0 to 1. */
  progress: number;
}

export interface FourTakesProps extends Omit<React.ComponentProps<"section">, "children"> {
  /** What was asked for. */
  prompt: string;
  takes: Take[];
  /** Width divided by height of the pictures. */
  ratio?: number;
  onKeep?: (id: string) => void;
  /** Makes more in the direction of this one. */
  onMore?: (id: string) => void;
  /** Starts over with the same prompt. */
  onAgain?: () => void;
}

/** Pictures from a model, coming into focus as they are made. Look at one up close, keep it, or ask for more like it. */
export function FourTakes({ prompt, takes, ratio = 4 / 3, onKeep, onMore, onAgain, className, ...props }: FourTakesProps) {
  const grid = React.useRef<HTMLDivElement>(null);
  const boxes = React.useRef<Map<string, DOMRect>>(new Map());
  const [near, setNear] = React.useState<string | null>(null);
  const done = takes.filter((take) => take.progress >= 1).length;
  const close = takes.find((take) => take.id === near && take.progress >= 1);

  const look = (id: string | null) => {
    boxes.current = new Map(Array.from(grid.current!.querySelectorAll<HTMLElement>("[data-take]"), (tile) => [tile.dataset.take!, tile.getBoundingClientRect()]));
    setNear(id);
  };

  // Every picture travels from where it was to where it is now.
  React.useLayoutEffect(() => {
    if (!boxes.current.size || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const tile of grid.current!.querySelectorAll<HTMLElement>("[data-take]")) {
      const [was, is] = [boxes.current.get(tile.dataset.take!), tile.getBoundingClientRect()];
      if (!was || !is.width) continue;
      tile.animate([{ transform: `translate(${was.left - is.left}px, ${was.top - is.top}px) scale(${was.width / is.width}, ${was.height / is.height})` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.85,.25,1)" });
    }
    boxes.current.clear();
  }, [near]);

  return (
    <section
      aria-label={prompt}
      className={cn("w-full max-w-xl", className)}
      onKeyDown={(event) => {
        if (!close) return;
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        const ready = takes.filter((take) => take.progress >= 1);
        if (step) look(ready[(ready.indexOf(close) + step + ready.length) % ready.length].id);
        else if (event.key === "Escape") look(null);
        else return;
        event.preventDefault();
      }}
      {...props}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-medium text-pretty">{prompt}</p>
          <p role="status" className="mt-0.5 text-sm text-muted-foreground">
            {done === takes.length ? `${done} takes, all done` : `${done} of ${takes.length} done`}
          </p>
        </div>
        {onAgain && (
          <button type="button" onClick={() => { setNear(null); onAgain(); }} className="-mt-1.5 inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
            <ArrowRotateClockwiseIcon size={17} /> Again
          </button>
        )}
      </div>

      <div ref={grid} className="grid gap-2" style={{ gridTemplateColumns: close ? `repeat(${Math.max(1, takes.length - 1)}, minmax(0, 1fr))` : "repeat(2, minmax(0, 1fr))" }}>
        {takes.map((take, i) => {
          const ready = take.progress >= 1;
          const mine = close?.id === take.id;
          const left = 1 - Math.min(1, take.progress);
          return (
            <div key={take.id} data-take={take.id} className={cn("group relative origin-top-left overflow-hidden rounded-xl bg-muted", mine && "order-first col-span-full")} style={{ aspectRatio: ratio }}>
              {take.src && (
                <img
                  src={take.src}
                  alt={ready ? take.alt : ""}
                  draggable={false}
                  className="absolute inset-0 size-full object-cover transition-[filter,scale,opacity] duration-700 ease-out motion-reduce:transition-none"
                  style={{ filter: ready ? "none" : `blur(${(4 + left * 34).toFixed(1)}px) saturate(${(1 + left * 0.5).toFixed(2)})`, scale: ready ? 1 : 1.15 + left * 0.25, opacity: Math.min(1, 0.25 + take.progress * 1.2) }}
                />
              )}
              {ready ? (
                <button type="button" aria-pressed={mine} aria-label={`Take ${i + 1}: ${take.alt}`} onClick={() => look(mine ? null : take.id)} className={cn("absolute inset-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset", mine ? "cursor-zoom-out" : "cursor-zoom-in")} />
              ) : (
                <span role="progressbar" aria-label={`Take ${i + 1}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(take.progress * 100)} className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
                  {take.progress > 0 ? `${Math.round(take.progress * 100)}%` : "Waiting"}
                </span>
              )}
              {mine && (
                <button type="button" aria-label="Back to all takes" onClick={() => look(null)} className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-black/55 text-white outline-none hover:bg-black/75 focus-visible:ring-3 focus-visible:ring-white">
                  <XmarkIcon size={18} />
                </button>
              )}
              {mine && (
                <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-2 transition-opacity duration-300 starting:opacity-0">
                  {onKeep && (
                    <button type="button" onClick={() => onKeep(take.id)} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-black outline-none hover:bg-white/90 focus-visible:ring-3 focus-visible:ring-white/60">
                      <DownloadIcon size={17} /> Keep it
                    </button>
                  )}
                  {onMore && (
                    <button type="button" onClick={() => { look(null); onMore(take.id); }} className="inline-flex h-11 items-center gap-2 rounded-full bg-black/55 px-5 text-sm font-medium text-white outline-none hover:bg-black/75 focus-visible:ring-3 focus-visible:ring-white">
                      <LayersPlusIcon size={17} /> More like this
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
