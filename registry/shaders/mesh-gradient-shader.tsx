"use client";

import type { ComponentProps } from "react";
import { MeshGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpIAAABXRUJQVlA4IIYAAADQBACdASoYABIAPrVOoUonJKMhsAgA4BaJamR5TuLl/nQZ1Yy7EweGDW4Q6BsY6AD+7P2TkqqQmvQXMhcG1YrLgPwtdk9Ub3gaZhF74TPNEo3+k1HO52gdlW0rIMgg+id9/crbDPcV3xeQwv3Awr+766/cK5VsBXq1WinckodB25vg3D0AAA==";

type Look = Omit<ComponentProps<typeof MeshGradient>, "ref" | "children">;

export interface MeshGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Soft swaths of color that drift past each other and never quite repeat. */
export function MeshGradientShader({ ref, className, children, paused, ...look }: MeshGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <MeshGradient
          stops={[
            { color: "#0f4c5c", position: 0 },
            { color: "#2a9d8f", position: 0.28 },
            { color: "#f6d79b", position: 0.55 },
            { color: "#f08a5d", position: 0.78 },
            { color: "#b83b5e", position: 1 },
          ]}
          count={4}
          swirl={0.4}
          speed={0.8}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default MeshGradientShader;
