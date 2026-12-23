"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Ring, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrwAAABXRUJQVlA4ILAAAAAwBQCdASoYABIAPpFAmUmlo6IhKAqosBIJQBOl+BKvrOX+KpeJesUk/8froQQX0po6wAD+9wmGzAuDaUU2iHjqSrNYUjJqacGW5Lo+xRM5Yh97gabAYCOOH6B/94605oOTgP/dfQGgDyRHFgxgIeWTa6oSvXSivwAbko8B7ZpDX0gjp3x3+safT90WJDygatVXkqpCMBv1VFvCkQkj7FgADVGKkz3i4uK2GbToaYAAAA==";

type Look = Omit<ComponentProps<typeof Ring>, "ref" | "children">;

export interface RingShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A ring with a band as thin as a wire or as thick as a tire. */
export function RingShader({ ref, className, children, paused, ...look }: RingShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#cfe3dc" />
          <Ring color="#1d6a72" radius={0.31} thickness={0.1} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RingShader;
