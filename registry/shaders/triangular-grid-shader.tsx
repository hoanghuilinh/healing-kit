"use client";

import type { ComponentProps } from "react";
import { TriangularGrid } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof TriangularGrid>, "ref" | "children">;

export interface TriangularGridShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Triangles set edge to edge, each a shade apart, like folded paper seen from above. */
export function TriangularGridShader({ ref, className, children, paused, ...look }: TriangularGridShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <TriangularGrid colorA="#1f5f6b" colorB="#0e3a45" cells={8} thickness={0.6} variation={0.7} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default TriangularGridShader;
