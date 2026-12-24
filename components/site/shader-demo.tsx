"use client";

import * as React from "react";

import { shaderDemos } from "@/lib/generated/shader-demos";
import { follows } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { RELAYED } from "./stand-in";

type Look = Record<string, unknown>;
type View = React.ComponentType<Look>;
interface Scene {
  View: View;
  /** The picture it works on. */
  src?: string;
  /** The second one, for a change between two pictures. */
  to?: string;
  scene?: "cut" | "pointer" | "press" | "html" | "camera";
  /** Anything else it needs on this site. */
  show?: Look;
}

const CALM = "(prefers-reduced-motion: reduce)";
const watchCalm = (notify: () => void) => {
  const query = window.matchMedia(CALM);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

const scenes = shaderDemos as unknown as Record<string, Scene>;

/** The engine builds a new program when `shapeType` changes, not when the type inside `shape` does. Without it, a star that becomes a ring stays a star of another size. */
export const kindsOf = (look: Look = {}): Look => Object.fromEntries(["shape", "shape3d"].filter((prop) => look[prop]).map((prop) => [`${prop}Type`, (look[prop] as { type?: string }).type]));

export const isShader = (id: string) => id in scenes;

export interface ShaderDemoProps {
  id: string;
  /** Settings that differ from the ones in the file. */
  look?: Look;
  /** Another picture to work on. */
  picture?: string;
  /** Shows the picture without the shader, to compare. */
  original?: boolean;
  className?: string;
  /** Drawn in place of the one in the kit. */
  view?: View;
}

/** One shader with everything it takes to see it work: a picture, a second one to change to, a pointer that moves. */
export function ShaderDemo({ id, look, picture, original, className, view }: ShaderDemoProps) {
  const { src = "", to = "", scene, show } = scenes[id];
  const View = view ?? scenes[id].View;
  const box = React.useRef<HTMLDivElement>(null);
  const photo = picture ?? src;
  const empty = scene === "pointer" || scene === "press";
  useWanderer(box, empty || follows(look), empty, scene === "press");

  return (
    <div ref={box} className={cn("relative overflow-hidden", className)}>
      {scene === "cut" ? (
        <Turns View={View} from={photo} to={photo === to ? src : to} look={look} />
      ) : (
        <View className="size-full" {...show} {...(photo && { src: photo })} {...look} {...kindsOf(look)}>
          {scene === "html" && <Interface />}
        </View>
      )}
      {original && photo && <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />}
    </div>
  );
}

/** Goes back and forth between two pictures, until someone takes over with the progress setting. For people who want less motion it stops halfway. */
function Turns({ View, from, to, look }: { View: View; from: string; to: string; look?: Look }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [turn, setTurn] = React.useState(0);
  const calm = React.useSyncExternalStore(watchCalm, () => window.matchMedia(CALM).matches, () => false);
  const stays = calm || look?.progress !== undefined;

  React.useEffect(() => {
    if (stays) return;
    let near = false;
    const eye = new IntersectionObserver(([entry]) => (near = entry.isIntersecting));
    eye.observe(box.current!);
    const next = () => near && document.visibilityState === "visible" && setTurn((n) => n + 1);
    const soon = setTimeout(next, 700);
    const later = setInterval(next, 3000);
    return () => {
      eye.disconnect();
      clearTimeout(soon);
      clearInterval(later);
    };
  }, [stays]);

  return (
    <div ref={box} className="size-full">
      <View className="size-full" src={!stays && turn % 2 ? to : from} to={to} {...(calm && { progress: 0.5 })} {...look} />
    </div>
  );
}

/**
 * Walks a pointer over the shader while nobody moves a real one, and presses now and then if there is something to press. The engine listens on the window.
 * For people who want less motion it only walks over a shader that is `empty` without a pointer, until there is a picture to hold.
 */
export function useWanderer(box: React.RefObject<HTMLDivElement | null>, on: boolean, empty: boolean, presses = false) {
  React.useEffect(() => {
    if (!on) return;
    const node = box.current!;
    const calm = window.matchMedia(CALM);
    let touched = -Infinity;
    let pressed = 0;
    let frame = 0;
    const real = (event: Event) => {
      if (event.isTrusted || (event as MouseEvent).detail === RELAYED) touched = performance.now();
    };
    const walk = (now: number) => {
      frame = requestAnimationFrame(walk);
      if (now - touched < 2500 || (calm.matches && (!empty || node.querySelector("[data-state=held]")))) return;
      const { left, top, width, height } = node.getBoundingClientRect();
      const t = now / 1000;
      const clientX = left + width * (0.5 + 0.33 * Math.sin(t * 1.5));
      const clientY = top + height * (0.5 + 0.29 * Math.sin(t * 2.2 + 0.6));
      const send = (sign: string) => window.dispatchEvent(new MouseEvent(sign, { clientX, clientY }));
      send("mousemove");
      if (!presses || now - pressed < 640) return;
      pressed = now;
      send("mousedown");
      send("mouseup");
    };
    const signs = ["mousemove", "mousedown", "touchstart", "touchmove"] as const;
    signs.forEach((sign) => window.addEventListener(sign, real, { passive: true }));
    frame = requestAnimationFrame(walk);
    return () => {
      cancelAnimationFrame(frame);
      signs.forEach((sign) => window.removeEventListener(sign, real));
    };
  }, [box, on, empty, presses]);
}

/** Something real to press and type into, for the shader that draws HTML. */
function Interface() {
  const [name, setName] = React.useState("");
  const [greeted, setGreeted] = React.useState("");
  return (
    <form
      className="grid size-full place-content-center justify-items-start gap-5 p-8 text-white"
      onSubmit={(event) => {
        event.preventDefault();
        setGreeted(name.trim() || "stranger");
      }}
    >
      <p role="status" className="max-w-md text-5xl font-medium text-balance">{greeted ? `Good evening, ${greeted}` : "Who goes there?"}</p>
      <div className="flex w-full max-w-md gap-2">
        <input value={name} onChange={(event) => setName(event.target.value)} aria-label="Your name" placeholder="Your name" autoComplete="off" className="h-12 min-w-0 flex-1 rounded-full border border-white/50 bg-transparent px-5 text-base placeholder:text-white/70" />
        <button type="submit" className="h-12 rounded-full bg-white px-6 text-base font-medium text-black">Answer</button>
      </div>
    </form>
  );
}
