"use client";

import type { ComponentProps } from "react";
import { WaveletNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof WaveletNoise>, "ref" | "children">;

export interface WaveletNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Overlapping ripples that look combed, somewhere between fur and wind on water. */
export function WaveletNoiseShader({ ref, className, children, paused, ...look }: WaveletNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <WaveletNoise
          stops={[
            { color: "#08242f", position: 0.25 },
            { color: "#12606b", position: 0.45 },
            { color: "#6bc0ad", position: 0.65 },
            { color: "#f2ecd0", position: 0.88 },
          ]}
          scale={1.1}
          speed={0.5}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WaveletNoiseShader;
