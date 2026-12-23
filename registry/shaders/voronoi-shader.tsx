"use client";

import type { ComponentProps } from "react";
import { Voronoi } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAADQAwCdASoYABIAPpFAmEmlo6IhKAqosBIJZQ3ERUgqAAIJhojeA8AA/us2/8Qu9jbf6iIgpJUGj4xX+3RVhjiXIx+Pti0ZfAiE1qfQBUjBw4p5DJHIvYBPeAKHtxjkUgxxGhYAAAA=";

type Look = Omit<ComponentProps<typeof Voronoi>, "ref" | "children">;

export interface VoronoiShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Cells that jostle for room. In these colors, the side of a giraffe. */
export function VoronoiShader({ ref, className, children, paused, ...look }: VoronoiShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Voronoi
          colorA="#b9672c"
          colorB="#7b3813"
          colorBorder="#f7e3bd"
          scale={6}
          speed={0.3}
          edgeIntensity={1}
          edgeSoftness={0.03}
          colorSpace="oklab"
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default VoronoiShader;
