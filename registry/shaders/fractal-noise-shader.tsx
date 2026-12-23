"use client";

import type { ComponentProps } from "react";
import { FractalNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqgAAABXRUJQVlA4IJwAAACQBQCdASoYABIAPpE8mUgloyKhKA1QsBIJQBOmbthTAp9MEcoZyPGy3sWlpxmcysYb5q8UAAD+8EyD7y8lAw7+qVCkuNQJZs5tO6bFOMgcCUQtL4llEwz7+EGIMLiN0Zzfq2IS8JtQ/9tuB2bJAIJentGmTbFymJe9PPGZgGHrpCa2eY614CSMSsM4LueSMo3at+YgAYBzBYWsAAA=";

type Look = Omit<ComponentProps<typeof FractalNoise>, "ref" | "children">;

export interface FractalNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Noise with finer noise inside it. With these colors it is a sky with slow clouds. */
export function FractalNoiseShader({ ref, className, children, paused, ...look }: FractalNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <FractalNoise
          stops={[
            { color: "#3d86c6", position: 0.3 },
            { color: "#8fc0e2", position: 0.5 },
            { color: "#ffffff", position: 0.72 },
          ]}
          octaves={6}
          detail={1.4}
          speed={0.1}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FractalNoiseShader;
