"use client";

import type { ComponentProps } from "react";
import { Particles } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnAAAABXRUJQVlA4IGQAAABwBACdASoYABIAPpE6mEelo6KhMAgAsBIJZQDCgCHgTMJZGyrf+0STnkQ/AAD++u0rMpEG+Z6IG1sysDQ/W344aDYalZh0QtXBXZuUr5nW8hUOkuF9MJEQpugrVkbBBuoAAAAA";

type Look = Omit<ComponentProps<typeof Particles>, "ref" | "children">;

export interface ParticlesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Thousands of points that settle into a shape, scatter from the pointer and drift back home. */
export function ParticlesShader({ ref, className, children, paused, ...look }: ParticlesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0d0f14]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Particles
          colorA="#ffd08a"
          colorB="#ff6a4d"
          count={14000}
          size={2.2}
          particleShape="glow"
          exposure={1.8}
          agitation={0.08}
          shape={{
            type: "torus3D",
            radius: 0.28,
            tube: 0.11,
            rotX: 52,
            rotY: { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.1, easing: "linear" },
          }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ParticlesShader;
