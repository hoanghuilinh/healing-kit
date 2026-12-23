"use client";

import type { ComponentProps } from "react";
import { Circle, FilmGrain, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrQAAABXRUJQVlA4IKgAAAAwBQCdASoYABIAPpE+mEilo6IhMBgIALASCWwAnTKEe0EABT3heXKSsh43OBOWPysGAAD++XMcMCrUZJlUkk46canA74rhgEdCPyyE/ZHyQ5x2X0n6KqX9BIOBYWbeMjuN9rTq4eArjE7oR/um9VtREOxAKA2Ha+wjo3ZRCQNpgp2fJPWUu+n4TV9Y/QpPfPMeyy6TKM4B7Pv7/9wj6GoRq7T3hwM5sAA=";

type Look = Omit<ComponentProps<typeof Circle>, "ref" | "children">;

export interface CircleShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A circle, sharp or soft, filled or outlined. Soft and large, it is a glow. Used as a mask, it is a porthole. */
export function CircleShader({ ref, className, children, paused, ...look }: CircleShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f7ead6" />
          <Circle color="#e4472e" radius={0.8} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CircleShader;
