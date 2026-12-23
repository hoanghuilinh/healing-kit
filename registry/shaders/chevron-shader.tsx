"use client";

import type { ComponentProps } from "react";
import { Chevron } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof Chevron>, "ref" | "children">;

export interface ChevronShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Zigzag stripes that march slowly upward, or stand still if you ask them to. */
export function ChevronShader({ ref, className, children, paused, ...look }: ChevronShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Chevron colorA="#1d2f4f" colorB="#f2b23e" count={7} balance={0.42} speed={0.12} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ChevronShader;
