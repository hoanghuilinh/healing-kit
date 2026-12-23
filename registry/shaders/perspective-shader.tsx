"use client";

import type { ComponentProps } from "react";
import { Checkerboard, Perspective } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof Perspective>, "ref" | "children">;

export interface PerspectiveShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Lays whatever is below it flat and tilts it away, all the way to the horizon. */
export function PerspectiveShader({ ref, className, children, paused, ...look }: PerspectiveShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f3b27a]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <Checkerboard colorA="#f8ead2" colorB="#b5452c" cells={22} />
          <Perspective tilt={64} pan={0} zoom={1.6} offset={{ x: 0.5, y: 0.5 }} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PerspectiveShader;
