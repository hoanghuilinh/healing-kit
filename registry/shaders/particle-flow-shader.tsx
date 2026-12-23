"use client";

import type { ComponentProps } from "react";
import { ParticleFlow } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAwBACdASoYABIAPrVUo00nJKMiKAgA4BaJZwDA3BhaD02kcwR1a2h7orAA/u5LAJzAL/UHKPu5R2Gt4oVqjJzwbtMDcv963RztmD3my/NZcMQE/kIQAmzx0/ngzDAAAAA=";

type Look = Omit<ComponentProps<typeof ParticleFlow>, "ref" | "children">;

export interface ParticleFlowShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Dust drifting in sunlight. Wave the pointer through it and the eddies carry on for a while. */
export function ParticleFlowShader({ ref, className, children, paused, ...look }: ParticleFlowShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#10201c]", className)}
      paused={paused}
      warmup={1500}
      poster={poster}
      layers={
        <ParticleFlow
          colorA="#8fd6bd"
          colorB="#ffd98e"
          count={9000}
          size={1.3}
          trails={0.6}
          swirl={32}
          ambient={0.4}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ParticleFlowShader;
