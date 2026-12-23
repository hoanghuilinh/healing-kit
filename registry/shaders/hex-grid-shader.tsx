"use client";

import type { ComponentProps } from "react";
import { HexGrid } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqgAAABXRUJQVlA4IJwAAABwBQCdASoYABIAPrVOokunJCMhqAqo4BaJQBfs0AlsYBPkDMI8O0uGOcoENdObF/6yDvgAAP617jfq+XSLbm5lpJZ4UsIlp4Ny24A69sEp//IMdvPbzwB/tSiEWRiI6VKCRlp20ukxrEWaNWF8/9pt1aNOjl217yFICUFbuWuh8g8WH1v6lHCDW6iZz7vW1c2dg3HJIhGg9CAAAAA=";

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
