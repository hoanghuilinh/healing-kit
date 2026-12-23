"use client";

import type { ComponentProps } from "react";
import { ContourLines, PerlinNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAwBACdASoYABIAPpFCnEolo6KhqAgAsBIJZwDLLBl13xGUUxWN0PzACAAA/vMVyrVpiS4wmkmxQEVgjaIWmie+RHR9bBN9tCpPVukGkx8XH+T76XKWFMAA";

type Look = Omit<ComponentProps<typeof ContourLines>, "ref" | "children">;

export interface ContourLinesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Draws a line wherever the light changes level. Over noise, it is a hiking map. */
export function ContourLinesShader({ ref, className, children, paused, ...look }: ContourLinesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <PerlinNoise colorA="#000000" colorB="#ffffff" scale={0.9} speed={0.2} contrast={0.3} />
          <ContourLines
            levels={16}
            lineWidth={1.4}
            gamma={1}
            colorMode="custom"
            lineColor="#8a5a34"
            backgroundColor="#f1e8d2"
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ContourLinesShader;
