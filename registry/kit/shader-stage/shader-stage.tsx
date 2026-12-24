"use client";

import * as React from "react";
import { Shader } from "shaders/react";

import { cn } from "@/lib/utils";

export interface ShaderStageProps extends React.ComponentProps<"div"> {
  /** What to draw: layers from shaders/react. The first one is at the bottom. */
  layers: React.ReactNode;
  /** A picture for while the shader gets ready, and for browsers that cannot run it. A tiny one is blurred into a wash of color. */
  poster?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
  /** Holds it still. People who ask their system for less motion get a still picture without this. */
  paused?: boolean;
  /** How long it runs before it is held still, in milliseconds. Smoke and ink need time to spread. */
  warmup?: number;
  /** What becomes of light that is brighter than the screen can show. "linear" leaves every color as it is and cuts off the rest. The others roll it off, each in its own way. */
  toneMapping?: React.ComponentProps<typeof Shader>["toneMapping"];
  /** By default a hex color comes out as exactly that color. "p3-linear" also reaches the richer colors of a wide gamut screen, and mutes a hex color a little. */
  colorSpace?: React.ComponentProps<typeof Shader>["colorSpace"];
}

const CALM = "(prefers-reduced-motion: reduce)";
const watchCalm = (notify: () => void) => {
  const query = window.matchMedia(CALM);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/** Layers as text, to tell a real change from a parent that rendered again. Skips what React keeps to itself. */
const describe = (layers: React.ReactNode) =>
  JSON.stringify(layers, (key, value) => (key.startsWith("_") ? undefined : typeof value === "function" ? value.displayName || value.name : value));

/** The type inside a shape, which may also come as JSON. A plain word like "streak" is no outline. */
const kindOf = (shape: unknown): string | undefined => {
  try {
    return (typeof shape === "string" ? JSON.parse(shape) : shape)?.type;
  } catch {}
};

/**
 * Gives every layer with a `shape` the matching `shapeType`, which is the name the engine goes by. Without it the outline
 * stays what it was when `shape` gets another type, and two stages on a page that differ in nothing else both draw the first one's.
 */
const withKinds = (layers: React.ReactNode): React.ReactNode =>
  React.Children.map(layers, (layer) => {
    if (!React.isValidElement<Record<string, unknown>>(layer)) return layer;
    const { shape, shape3d, children, ...props } = layer.props;
    const [flat, solid] = [kindOf(shape), kindOf(shape3d)];
    const inside = children && typeof children === "object" ? [withKinds(children as React.ReactNode)] : [];
    return React.cloneElement(layer, { ...(flat && { shapeType: flat }), ...(solid && { shape3dType: solid }), ...props }, ...inside);
  });

/** Resolves once the poster has loaded. Effects that work on a picture have nothing to show before that. */
const developed = async (photo: HTMLImageElement | null) => photo?.decode().catch(() => {});

/** A frame for WebGPU shaders: a poster first, the shader once it is ready, a still picture for people who want less motion. */
export function ShaderStage({ ref, layers, poster, alt = "", paused = false, warmup = 600, toneMapping = "linear", colorSpace = "srgb", className, children, ...props }: ShaderStageProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const photo = React.useRef<HTMLImageElement>(null);
  const calm = React.useSyncExternalStore(watchCalm, () => window.matchMedia(CALM).matches, () => false);
  const still = calm || paused;
  const [near, setNear] = React.useState(false);
  /** When the shader drew its first picture, or 0. */
  const [since, setSince] = React.useState(0);
  const [shown, setShown] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const [missing, setMissing] = React.useState(false);
  const [size, setSize] = React.useState("");
  const scene = still ? `${toneMapping} ${colorSpace} ${describe(layers)}` : "";
  const state = missing ? "poster" : !shown && (still || !since) ? "waiting" : held ? "held" : "live";

  React.useEffect(() => {
    const node = root.current!;
    // Nothing starts until it is about to be seen. Off screen, the engine stops by itself.
    const eye = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (!entry.boundingClientRect.height) console.warn('ShaderStage has no height. Give it one, for example className="h-96".');
        setNear(true);
        eye.disconnect();
      },
      { rootMargin: "200px" },
    );
    eye.observe(node);
    let wait: ReturnType<typeof setTimeout>;
    const ruler = new ResizeObserver(() => {
      clearTimeout(wait);
      wait = setTimeout(() => setSize(`${node.offsetWidth} ${node.offsetHeight}`), 150);
    });
    ruler.observe(node);
    return () => {
      eye.disconnect();
      ruler.disconnect();
      clearTimeout(wait);
    };
  }, []);

  // To hold it still, let it run for a moment first. Again after a change or a new size.
  React.useEffect(() => {
    if (!still || !since) return;
    let off = false;
    let timer: ReturnType<typeof setTimeout>;
    void developed(photo.current).then(() => {
      if (off) return;
      timer = setTimeout(() => {
        setHeld(true);
        setShown(true);
      }, Math.max(300, since + warmup - performance.now()));
    });
    return () => {
      off = true;
      clearTimeout(timer);
      setHeld(false);
    };
  }, [still, since, warmup, scene, size]);

  const sheet = "absolute inset-0 -z-10 size-full motion-safe:transition-opacity motion-safe:duration-500";
  const drawn = state === "live" || state === "held";
  return (
    <div ref={root} data-state={state} className={cn("relative isolate overflow-hidden", className)} {...props}>
      {poster && <img ref={photo} src={poster} alt={alt} className={cn(sheet, "object-cover", poster.startsWith("data:") && "scale-125 blur-2xl", drawn && "opacity-0")} />}
      {near && (
        // The engine stops when its box leaves the frame. To hold the picture, the box goes and the canvas inside it stays where it was.
        <div aria-hidden className={cn(sheet, !drawn && "opacity-0")}>
          <Shader
            disableTelemetry
            colorSpace={colorSpace}
            toneMapping={toneMapping}
            className={cn("size-full", held && "translate-x-[-200%] [&>canvas]:translate-x-[200%]")}
            onReady={async () => {
              await developed(photo.current);
              setSince(performance.now());
              setShown(!still);
            }}
            onUnavailable={() => setMissing(true)}
          >
            {withKinds(layers)}
          </Shader>
        </div>
      )}
      {children}
    </div>
  );
}
