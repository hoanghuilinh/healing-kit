"use client";

import type { ComponentProps } from "react";
import { TriangularGrid } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrwAAABXRUJQVlA4ILAAAAAQBQCdASoYABIAPpFCnEolo6KhqAgAsBIJZQC7ABDMYja3aTxNmXGdbsfnL5u2b1oAAP7uqYNPVcEhhTPGdJQ3bnr7EEnRmina2sR2S+BnOLVjgr1V7QtlAnrf69aW5uE9UfpYidgR/WGjurhUSQfX3fIP/z56v5/hHWYcYGKGtXWVpKn2QEgvC8rGqqsyKSJ2xY2hA1Xh1fWXh4H2iVYz/0nGH21dDII05BZBVTAAAA==";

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
