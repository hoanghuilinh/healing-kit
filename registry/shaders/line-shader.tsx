"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Line, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAAAQBACdASoYABIAPrVMn0mnJCKhMAgA4BaJZQC/OYuQ32xxxdn23EPXgAD+9Mor5xzbizlP46vIHx8h3NFcSeU/pveWBKpZnEXXH1tyK+u9eiMNDi9mPdroL6oJuxVBjmTV5hac9ABootVgAAA=";

type Look = Omit<ComponentProps<typeof Line>, "ref" | "children">;

export interface LineShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A straight line between two points: solid, dashed or dotted, with round or square ends. */
export function LineShader({ ref, className, children, paused, ...look }: LineShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#efe5d0" />
          <Line
            color="#20403c"
            pointA={{ x: 0.14, y: 0.78 }}
            pointB={{ x: 0.86, y: 0.22 }}
            thickness={0.09}
            style="dashed"
            dashLength={0.16}
            gapLength={0.13}
            {...look}
          />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LineShader;
