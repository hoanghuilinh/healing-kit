"use client";

import type { ComponentProps } from "react";
import { Scratches } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAABQAwCdASoYABIAPpFCnEolo6KhqAgAsBIJaS+9wANOCrZOQAD+8utozDr/eGsykBPEGMaRVwbRPMHEBafxTAwU+VDqtdF4AAA=";

type Look = Omit<ComponentProps<typeof Scratches>, "ref" | "children">;

export interface ScratchesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Fine scratches at every angle, like the back of an old watch. */
export function ScratchesShader({ ref, className, children, paused, ...look }: ScratchesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Scratches colorA="#efe6d6" colorB="#24272b" scale={1.2} thickness={1.4} speed={0.15} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ScratchesShader;
