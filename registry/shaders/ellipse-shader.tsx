"use client";

import type { ComponentProps } from "react";
import { Ellipse, FilmGrain, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRowAAABXRUJQVlA4IIAAAACQBACdASoYABIAPpE8mUiloyIhMBgIALASCWMAuwGLQG+2002Yq5zOeo7XfMAA/vHMjyUVR6A1Z0B7ZgNrkUOYGHrn6Xasjkuq4aVFzN6CMvmBi6PW6ulbyp5HcGFzYR3bQEfyJ7Rluv2RjekGZo18akuDxuqjgQJ6ULychwAAAA==";

type Look = Omit<ComponentProps<typeof Ellipse>, "ref" | "children">;

export interface EllipseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A circle that leans. Two radii and an angle. */
export function EllipseShader({ ref, className, children, paused, ...look }: EllipseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f2c1a8" />
          <Ellipse color="#7b2d3b" radiusX={0.44} radiusY={0.24} rotation={328} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default EllipseShader;
