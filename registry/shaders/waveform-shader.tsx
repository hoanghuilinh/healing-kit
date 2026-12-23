"use client";

import type { ComponentProps } from "react";
import { Waveform } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAABwBACdASoYABIAPrVQoEqnJSMhsBgIAOAWiWMAxxUgAYGK0jbrtGdj67w8kAD+93Za7gK1jMtGlfYu2G3a/MfQ/x6aSCfYIvRT0TD8OrX/J3yA651riWd4iJFakrwK15/o0K6+z3GC847ruuQAAAAA";

type Look = Omit<ComponentProps<typeof Waveform>, "ref" | "children">;

export interface WaveformShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Bars that move the way a voice does. Drive the height from a real sound, or let it hum on its own. */
export function WaveformShader({ ref, className, children, paused, ...look }: WaveformShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#14110f]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Waveform
          colorA="#ff7a59"
          colorB="#ffd37a"
          from={{ x: 0.08, y: 0.5 }}
          to={{ x: 0.92, y: 0.5 }}
          count={44}
          barWidth={0.5}
          height={0.7}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WaveformShader;
