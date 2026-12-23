"use client";

import * as React from "react";
import { ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

export interface ShaderCutProps extends Omit<ShaderStageProps, "layers" | "poster" | "warmup"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src: string;
  /** The shader in between. It gets the picture on top, how much of it is gone from 0 to 1, and whether it is on its way back. */
  cut: (top: React.ReactNode, gone: number, back: boolean) => React.ReactNode;
  /** The picture underneath, for when you move `progress` yourself. */
  to?: string;
  /** Takes over the change: 0 shows `src`, 1 shows `to`. */
  progress?: number;
  /** How long a change takes, in milliseconds. */
  duration?: number;
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Changes between pictures with a shader. Two pictures take turns on top, so every change runs the same way. */
export function ShaderCut({ src, cut, to, progress, duration = 1200, ...props }: ShaderCutProps) {
  const [scene, setScene] = React.useState({ under: src, over: src, gone: 0, back: false });
  const last = React.useRef(scene);
  const wanted = React.useRef(src);
  const busy = React.useRef(false);

  const change = React.useEffectEvent(async () => {
    if (busy.current) return;
    busy.current = true;
    const show = (next: Partial<typeof scene>) => setScene((last.current = { ...last.current, ...next }));
    // One change at a time. Whatever was asked for in the meantime comes next.
    while (wanted.current) {
      const next = wanted.current;
      const back = last.current.gone === 1;
      if ((back ? last.current.under : last.current.over) === next) break;
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = next;
      await image.decode().catch(() => {});
      show(back ? { over: next, back } : { under: next, back });
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // The engine loads the picture once more, from the cache this time.
      await pause(calm ? 0 : 150);
      const start = performance.now();
      await new Promise<void>((done) => {
        const step = (now: number) => {
          const t = calm || !duration ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
          show({ gone: back ? 1 - ease(t) : ease(t) });
          if (t < 1 && wanted.current) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
    }
    busy.current = false;
  });

  React.useEffect(() => {
    wanted.current = src;
    if (progress === undefined) void change();
  }, [src, progress]);
  React.useEffect(() => () => void (wanted.current = ""), []);

  const picture = (url: string) => <ImageTexture url={url} objectFit="cover" />;
  const byHand = progress !== undefined;
  return (
    <ShaderStage
      poster={byHand && progress > 0.5 ? (to ?? src) : src}
      layers={
        <>
          {picture(byHand ? (to ?? src) : scene.under)}
          {byHand ? cut(picture(src), progress, false) : cut(picture(scene.over), scene.gone, scene.back)}
        </>
      }
      {...props}
    />
  );
}
