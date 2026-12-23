"use client";

import type { ComponentProps } from "react";
import { Cross, FilmGrain, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqYAAABXRUJQVlA4IJoAAAAQBQCdASoYABIAPok2lkelIyIhN/VYAKARCWIANQAAc1lriqDUHJImtUBjmZmQEHQAAP7oz8ZlX6fQddEF3h+baqy9k3fAcSup4XOL+wwmY2pkTTtJDGSM0nZLIs+b+d/bWv5pj711fXnA75XX/xL3RbPJLweJ90yR2AGe9MYx/7iOEt2or83rBsuZOzVzoonSG4pW8hXQAAAA";

type Look = Omit<ComponentProps<typeof Cross>, "ref" | "children">;

export interface CrossShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A plus with arms as long, thick and round as you want them. */
export function CrossShader({ ref, className, children, paused, ...look }: CrossShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#2d5d50" />
          <Cross color="#f5d9b0" radius={0.34} thickness={0.11} rounding={0.05} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CrossShader;
