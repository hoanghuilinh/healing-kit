"use client";

import type { ComponentProps } from "react";
import { MeshGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqIAAABXRUJQVlA4IJYAAABwBQCdASoYABIAPpE8mEelo6KhMAgAsBIJagCdMs2sZ5IABYei2SK0QiuDCtSLdybXkvAcAP7vysUHnuugeU8xopvePG5hzP0KLM6yl78gmQ50GjwXk4k/lgfn/NePvCE+MhHMiU5q+nzgwt4fhXpbRFJZw9WGs/kDBzYX85lO92XY7NTRqHduX3UqdZrepU/4oIQVYAA=";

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
