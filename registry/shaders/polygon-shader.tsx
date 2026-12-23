"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Polygon, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqoAAABXRUJQVlA4IJ4AAADwBQCdASoYABIAPpE6l0eloyIhMAgAsBIJbACdMoRwN4tEgNsBdsAE7je3GrSawJWRDt2vLgeBQAD+VGpXwlD2wNdPYQhh0e8aWAAEbHox9YxcLt4dMyD/4ZsARUiHV9OMJL/G5W7+6eUYp82mLgmbY/ZmHVTD3AHn9/8SpbKs7MUjy3hpjEAkMdJntadOSGBy6tPErtAVHr8GaDAAAA==";

type Look = Omit<ComponentProps<typeof Polygon>, "ref" | "children">;

export interface PolygonShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Three sides to twelve, with corners as round as you like. */
export function PolygonShader({ ref, className, children, paused, ...look }: PolygonShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#d98e04" />
          <Polygon color="#fff3da" radius={0.4} sides={6} rounding={0.18} rotation={8} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PolygonShader;
