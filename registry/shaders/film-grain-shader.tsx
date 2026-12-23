"use client";

import type { ComponentProps } from "react";
import { FilmGrain, LinearGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoAAAABXRUJQVlA4IHQAAADQBACdASoYABIAPok2lkelIqIhN/VYAKARCWIArC/V66wCzOYi6WDaEX41ZWLUAAD++RPmVdNcZ0zQrWwxkiGmTWfWcvO7Vwd+3zvbFhsmSb2M/lcOc9S4xjqkmlwBkgqiy71lO0KCjOyc5+nILHbNrikAAA==";

type Look = Omit<ComponentProps<typeof FilmGrain>, "ref" | "children">;

export interface FilmGrainShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The fine noise of real film, heavier in the shadows. It also hides the bands in a gradient. */
export function FilmGrainShader({ ref, className, children, paused, ...look }: FilmGrainShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <LinearGradient
            stops={[
              { color: "#241536", position: 0 },
              { color: "#7a2f5c", position: 0.36 },
              { color: "#ee7a50", position: 0.7 },
              { color: "#ffd9a0", position: 1 },
            ]}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            colorSpace="oklab"
          />
          <FilmGrain strength={0.8} bias={1.4} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FilmGrainShader;
