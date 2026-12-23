"use client";

import type { ComponentProps } from "react";
import { ConicGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpIAAABXRUJQVlA4IIYAAACwBQCdASoYABIAPpE6mUeloyKhKA1QsBIJQBdmZL/GEAAclvP3NVXpen+MmuRNtACO7aQc1UAA/uv+hSJMbjMOPQTYSpPAR2Ij8Cm09p4JnU/Y6BX/i7d9jCBN1O/+e9Yqz0K3DF2k+1uladbdyQSiCEi1SxjxCvf5o9cq9Y7LKTrW+xDQAA==";

type Look = Omit<ComponentProps<typeof ConicGradient>, "ref" | "children">;

export interface ConicGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Color that turns around a point, from dawn to dusk and back again without a seam. */
export function ConicGradientShader({ ref, className, children, paused, ...look }: ConicGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <ConicGradient
          stops={[
            { color: "#ffd9a0", position: 0 },
            { color: "#f0764a", position: 0.2 },
            { color: "#7a2f6b", position: 0.42 },
            { color: "#1b2a5a", position: 0.6 },
            { color: "#4f8fa8", position: 0.8 },
            { color: "#ffd9a0", position: 1 },
          ]}
          center={{ x: 0.5, y: 0.62 }}
          rotation={200}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ConicGradientShader;
