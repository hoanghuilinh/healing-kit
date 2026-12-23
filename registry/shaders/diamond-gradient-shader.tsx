"use client";

import type { ComponentProps } from "react";
import { DiamondGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAACwBQCdASoYABIAPrVQoUwnJKMiKAqo4BaJZTuHoDf/83ZtXK/XSP9bwiS0gj3QPV45HOX4bTAA/t1QC1Ha6UXuyM0Lk8rYrYq6lIDZDqhCab8pcrL/v5t5G30c/gSVq0j/52O4FXH5Okp/KLHiX1wRxuswjz8BVs8UK0i1nSng+5WQJ+OVNoPt7OTEkmPWFh6y1pRCijrejAZhwIO1ogUttMYjy689oc234vAAAAA=";

type Look = Omit<ComponentProps<typeof DiamondGradient>, "ref" | "children">;

export interface DiamondGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A gradient that grows outward in diamonds. Repeat it and it becomes a tile. */
export function DiamondGradientShader({ ref, className, children, paused, ...look }: DiamondGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <DiamondGradient colorA="#ffcf8a" colorB="#54203f" size={0.36} repeat={3} roundness={0.12} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DiamondGradientShader;
