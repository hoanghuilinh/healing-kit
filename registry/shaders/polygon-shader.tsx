"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Polygon, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqgAAABXRUJQVlA4IJwAAADQBQCdASoYABIAPrVQnksnJKKhsBgIAOAWiWwAnTMS+1+LbyxJAAG3oiU/lJvco+M1u/ynLWqAAPxczNoDOtRMqdXJ8D1ohabjpHFCULmMWXZV/8Ym4iNRp3XHazAytLfufAi3s08/b0q9VVWHHynPvDI8jgQ8LFkHrH5wlIyIsHYGeBYcn6JFhGV7g69/K9oWsMzf8wksHgHAAAA=";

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
