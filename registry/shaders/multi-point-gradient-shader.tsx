"use client";

import type { ComponentProps } from "react";
import { MultiPointGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRogAAABXRUJQVlA4IHwAAAAwBQCdASoYABIAPrVInUmnJCKhMAgA4BaJZgCxHzQ+HarAYGzEdmuC0g8ogSSFJp77gAD+0y29RmtGDKo966ywvd/J1+cxiuoF7z48Sdt8WeJRZF6J4L2/TAPV1ce2BW5cfiGjBKUVFfzQTBo+lM0Kqnzfov5Y8E/p2AAA";

type Look = Omit<ComponentProps<typeof MultiPointGradient>, "ref" | "children">;

export interface MultiPointGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Five colors, five places. Move a point and everything around it follows. */
export function MultiPointGradientShader({ ref, className, children, paused, ...look }: MultiPointGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <MultiPointGradient
          colorA="#ff9e7a"
          positionA={{ x: 0.14, y: 0.18 }}
          colorB="#ffd98f"
          positionB={{ x: 0.82, y: 0.12 }}
          colorC="#7cc6b8"
          positionC={{ x: 0.12, y: 0.86 }}
          colorD="#4f86b8"
          positionD={{ x: 0.9, y: 0.84 }}
          colorE="#fff4df"
          positionE={{ x: 0.52, y: 0.48 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default MultiPointGradientShader;
