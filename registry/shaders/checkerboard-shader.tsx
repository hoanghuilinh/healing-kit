"use client";

import type { ComponentProps } from "react";
import { Checkerboard } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof Checkerboard>, "ref" | "children">;

export interface CheckerboardShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Two colors, taking turns. From kitchen floor to racing flag, depending on the colors. */
export function CheckerboardShader({ ref, className, children, paused, ...look }: CheckerboardShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Checkerboard colorA="#f6ead3" colorB="#2f6f63" cells={8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CheckerboardShader;
