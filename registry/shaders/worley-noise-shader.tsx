"use client";

import type { ComponentProps } from "react";
import { WorleyNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnYBAABXRUJQVlA4IGoBAACQBwCdASoYABIAPrVQoEwnJKMiKAqo4BaJbACxHzLlxSP6AJZjjUvPtW7vOk9MhQstkDeHZ4AQbsOxCRMeKt84WLjg86QA/spetLrbGKDYHTLwOEJK2u8c4iErbL3qe4L+IUqCuUprgigdJjpbc1Hsm/13KXct836s9N7LlZN+ESYx85S/ZfOIGCGdpmhLkohm7q9Uu+HR6hXAV65poG54OXXfYs7Y6+2S1RurQdaMWnTyW/4xrEFg0NdfJyDRntVjYkuTjwcptkD7MPp/Qn3oKAGPntx/ea02adOHiU2BNueXc/G3vcgqZUvx6JcVIJsuW8iCVzZgdx+5i55JhExj0UGXL3xpBRPR3iJFRq8wg9gHtKRjTiu01g8huFEjzM37PZV1ee9OhBa3tJz90uf74Al5W+7o9gQAbnhNZeqQaesXkwYL+tj2F6Lw+zJQp9whluq3OO5FIJIeCsDmMjhFSMAB0S1DXAAAAA==";

type Look = Omit<ComponentProps<typeof WorleyNoise>, "ref" | "children">;

export interface WorleyNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Distance to the nearest point, drawn as light. These settings give the bright net on the floor of a pool. */
export function WorleyNoiseShader({ ref, className, children, paused, ...look }: WorleyNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <WorleyNoise
          colorA="#e6fff8"
          colorB="#0f7f97"
          scale={4}
          mode="f2MinusF1"
          contrast={1.8}
          balance={0.2}
          speed={0.6}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WorleyNoiseShader;
