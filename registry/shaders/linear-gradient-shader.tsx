"use client";

import type { ComponentProps } from "react";
import { LinearGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAACwAwCdASoYABIAPq1Em0mpI6KhMAwBIBWJQAALeinrOihYL7yBgAD+7tiogBnT7x0DAv4DP/Ox1iW3sN2H0H1ByH61t7oOLoCxDp7Birm4gtuwd/ufVS6F4uTYn8AAAAA=";

type Look = Omit<ComponentProps<typeof LinearGradient>, "ref" | "children">;

export interface LinearGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A straight gradient with as many stops as you like, mixed in a color space that keeps the middle bright. */
export function LinearGradientShader({ ref, className, children, paused, ...look }: LinearGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <LinearGradient
          stops={[
            { color: "#16324f", position: 0 },
            { color: "#4b6c8f", position: 0.34 },
            { color: "#f0a36b", position: 0.68 },
            { color: "#ffe2b0", position: 1 },
          ]}
          start={{ x: 0.42, y: 0 }}
          end={{ x: 0.58, y: 1 }}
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
export default LinearGradientShader;
