"use client";

import type { ComponentProps } from "react";
import { WorleyNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof WorleyNoise>, "ref" | "children">;

export interface WorleyNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Distance to the nearest point, drawn as light. These settings give the bright net on the floor of a pool. */
export function WorleyNoiseShader({ ref, className, children, paused, ...look }: WorleyNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <WorleyNoise
          colorA="#e6fff8"
          colorB="#0f7f97"
          scale={4}
          mode="f2MinusF1"
          contrast={1.8}
          balance={0.2}
          speed={0.6}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WorleyNoiseShader;
