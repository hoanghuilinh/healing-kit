"use client";

import type { ComponentProps } from "react";
import { Arc, FilmGrain, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqQAAABXRUJQVlA4IJgAAAAwBQCdASoYABIAPoE2lEelIyIhN/qoAKAQCUAWI+S+qyAAp1Bfp1vFI0rujgbTcR2gAAD++hnUBT0UeLj3VtfPsE0W0UAset5KWbcvdJf75J23AlVrpjWcOQDSlGl+klPjfWXFhgXnGbn2tRs7QzLIJguCGDvgho26rw+3HUfNwbZXqwrae2XCnxZADzNrnhnicLXwMAAAAA==";

type Look = Omit<ComponentProps<typeof Arc>, "ref" | "children">;

export interface ArcShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A slice of a circle. Open it, close it, and it is a pie, a fan or a half moon. */
export function ArcShader({ ref, className, children, paused, ...look }: ArcShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f3dfc1" />
          <Arc color="#2c6e6b" radius={0.4} aperture={262} rotation={128} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ArcShader;
