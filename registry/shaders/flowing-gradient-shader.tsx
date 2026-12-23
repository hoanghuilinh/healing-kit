"use client";

import type { ComponentProps } from "react";
import { FlowingGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof FlowingGradient>, "ref" | "children">;

export interface FlowingGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Wide bands of color that slide over each other like heavy silk. */
export function FlowingGradientShader({ ref, className, children, paused, ...look }: FlowingGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <FlowingGradient colorA="#2a1040" colorB="#7a2f6b" colorC="#f0764a" colorD="#ffd9a0" speed={0.8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FlowingGradientShader;
