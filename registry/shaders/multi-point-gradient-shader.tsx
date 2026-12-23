"use client";

import type { ComponentProps } from "react";
import { MultiPointGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAACwBQCdASoYABIAPpE4lkeloyIhMAgAsBIJZACxHuN+HarAYGy++JHDCAqbYFUaHsyW+jFFi8AA/ucu6evIaKP7kOOKPrtqAyP9aDzGV0QBWAhK0mgysrktWo7hugKzrXPJeAxAeilsQo9Dre14nwXIjZK5ZoQen1uAAA==";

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
