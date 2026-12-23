"use client";

import type { ComponentProps } from "react";
import { HexGrid } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof HexGrid>, "ref" | "children">;

export interface HexGridShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A honeycomb, each cell a slightly different amber. */
export function HexGridShader({ ref, className, children, paused, ...look }: HexGridShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <HexGrid colorA="#e59a1c" colorB="#fff0c2" cells={9} thickness={3} variation={0.45} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default HexGridShader;
