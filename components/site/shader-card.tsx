"use client";

import * as React from "react";
import Link from "next/link";

import type { ShaderEntry } from "@/lib/shader-groups";
import { cn } from "@/lib/utils";

import { shaderPicture } from "./load";
import { useGpu } from "./use-gpu";
import { useTaken } from "./use-url";
import { useTurn } from "./work";

// The engine and the list of shaders only come once somebody wants to see one move.
const Demo = React.lazy(() => import("./shader-demo").then(({ ShaderDemo }) => ({ default: ShaderDemo })));
/** These two wait for somebody to type or to let them use the camera, so there is nothing to watch from outside. */
const QUIET = ["html-in-canvas", "webcam-texture"];

interface ShaderCardProps {
  entry: ShaderEntry;
  as?: "h2" | "h3";
  run?: "hover" | "seen";
  eager?: boolean;
  /** As high as the row it hangs in, on a wide screen. */
  tall?: boolean;
  sizes?: string;
  className?: string;
}

/** One shader on the wall: a still picture that comes alive. */
export function ShaderCard({ entry, as: Tag = "h3", run = "hover", eager, tall, sizes = "(min-width: 1280px) 18vw, (min-width: 1024px) 24vw, (min-width: 640px) 33vw, 50vw", className }: ShaderCardProps) {
  const box = React.useRef<HTMLDivElement>(null);
  const [taken] = useTaken();
  const due = useTurn(box, run, true) && !QUIET.includes(entry.id) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const live = useGpu(due) && due;

  return (
    <article data-work className={cn("group relative text-label", tall && "lg:flex lg:flex-col", className)}>
      <div aria-hidden className="spotlight pointer-events-none absolute -inset-x-[14%] -top-[18%] bottom-0" />
      <div ref={box} className={cn("relative aspect-4/3 overflow-hidden rounded-[3px] bg-card shadow-work", tall && "lg:aspect-auto lg:flex-1")}>
        <img {...shaderPicture(entry.id)} sizes={sizes} alt="" width={800} height={600} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className="absolute inset-0 size-full object-cover" />
        {live && (
          <React.Suspense fallback={null}>
            <Demo id={entry.id} className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 has-data-[state=live]:opacity-100" />
          </React.Suspense>
        )}
      </div>
      <div className="relative mt-3 flex gap-3">
        <div className="min-w-0 flex-1">
          <Tag className="font-medium">
            <Link href={`/shaders/${entry.id}`} className="rounded-sm underline-offset-4 outline-offset-4 group-hover:underline">
              {entry.title}
            </Link>
          </Tag>
          <p className="text-pretty text-muted-foreground first-letter:uppercase">{entry.kind}</p>
        </div>
        {taken.has(`${entry.id}-shader`) && <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-dot" role="img" aria-label="You have taken this one" title="You have taken this one" />}
      </div>
      <Link href={`/shaders/${entry.id}`} tabIndex={-1} aria-hidden className="absolute inset-0" />
    </article>
  );
}
