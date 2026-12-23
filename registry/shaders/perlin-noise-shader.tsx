"use client";

import type { ComponentProps } from "react";
import { PerlinNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof PerlinNoise>, "ref" | "children">;

export interface PerlinNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The classic smooth noise. In these colors it reads as a weather map. */
export function PerlinNoiseShader({ ref, className, children, paused, ...look }: PerlinNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <PerlinNoise
          stops={[
            { color: "#143a5a", position: 0.22 },
            { color: "#2a7f8e", position: 0.4 },
            { color: "#9fd0a5", position: 0.52 },
            { color: "#f3d27a", position: 0.66 },
            { color: "#e2694a", position: 0.82 },
          ]}
          scale={1.2}
          speed={0.4}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PerlinNoiseShader;
