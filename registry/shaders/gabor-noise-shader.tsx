"use client";

import type { ComponentProps } from "react";
import { GaborNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof GaborNoise>, "ref" | "children">;

export interface GaborNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Stripes that keep bending to follow each other, like a fingerprint or a zebra. */
export function GaborNoiseShader({ ref, className, children, paused, ...look }: GaborNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <GaborNoise colorA="#f3e9d8" colorB="#1f1a17" scale={1} frequency={10} contrast={2.4} speed={0.4} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GaborNoiseShader;
