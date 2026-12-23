"use client";

import type { ComponentProps } from "react";
import { SimplexNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof SimplexNoise>, "ref" | "children">;

export interface SimplexNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Smooth noise pushed hard until it turns into slow liquid shapes. */
export function SimplexNoiseShader({ ref, className, children, paused, ...look }: SimplexNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <SimplexNoise
          stops={[
            { color: "#431a4a", position: 0.36 },
            { color: "#d8434e", position: 0.44 },
            { color: "#ff9a4d", position: 0.58 },
            { color: "#ffe0a3", position: 0.72 },
          ]}
          scale={0.8}
          contrast={0.8}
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
export default SimplexNoiseShader;
