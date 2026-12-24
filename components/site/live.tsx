"use client";

import * as React from "react";
import { Shader, type CustomShaderProps } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** One version of the shader somebody is changing on the page around this frame. */
export interface Draft {
  turn: number;
  shader: CustomShaderProps<Record<string, unknown>>["src"];
}

const Drawn = React.createContext<Draft | null>(null);
/** What a starter draws here, in place of the shader in its own file. */
export const useLive = () => React.use(Drawn)!.shader;

/** What is on the stage, and what is being tried before it may go there. */
export const Rehearsal = React.createContext<{ running?: Draft; trial?: Draft; take?: number; onReady: (turn: number, canvas?: HTMLCanvasElement | null) => void }>({ onReady: () => {} });

/** Its number is all it is for: the frame holds a picture still until something about it is different. */
const Version = ({ children }: { turn: number; children: React.ReactNode }) => children;

/** The frame of a starter whose code can change. A change runs in a corner where nobody sees it first, so what is on the stage never breaks. */
export function LiveStage({ layers, ...props }: ShaderStageProps) {
  const { running, trial, take, onReady } = React.use(Rehearsal);
  const corner = React.useRef<HTMLDivElement>(null);
  return (
    <>
      {running && (
        <Drawn value={running}>
          <ShaderStage {...props} layers={<Version turn={running.turn}>{layers}</Version>} />
        </Drawn>
      )}
      {trial && (
        <Drawn value={trial}>
          <div ref={corner} aria-hidden className="pointer-events-none absolute top-0 left-0 size-16 opacity-0">
            <Shader key={`${trial.turn} ${take}`} disableTelemetry colorSpace="srgb" className="size-full" onReady={() => onReady(trial.turn, corner.current?.querySelector("canvas"))}>
              {layers}
            </Shader>
          </div>
        </Drawn>
      )}
    </>
  );
}
