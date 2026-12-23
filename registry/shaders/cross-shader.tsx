"use client";

import type { ComponentProps } from "react";
import { Cross, FilmGrain, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpwAAABXRUJQVlA4IJAAAAAwBQCdASoYABIAPqVCm0mmI6KhN/qoAMAUiWYAvf8BDAAHJXT7P7NISWMj2fp6WZTqAAD+4u0oHyMAnbTGi7T9J3I2XLgVDokOiuACs7I97QUVCYrwI+E8j+dutpmr8VWtKM5UPmr1qf5/VM96T0m+TqHWaMUu8+pwq+sxTmjt5Zexn8HkJdO0CoE6ybMAAAA=";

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
