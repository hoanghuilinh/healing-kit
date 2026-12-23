"use client";

import type { ComponentProps } from "react";
import { LiquidMetal } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnQAAABXRUJQVlA4IGgAAABQBACdASoYABIAPpE+mUilo6KhMBgIALASCWkAwoGLVG+11t3NxcA8c+GAAP70ytu399NJkvm1BljnYF5GZ0svOw/jQpXG3DMWyNQfCtVhab6HOMV4pr1dFIxAsLjYe6Bbl4dcWXYAAA==";

type Look = Omit<ComponentProps<typeof LiquidMetal>, "ref" | "children">;

export interface LiquidMetalShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Molten chrome that keeps flowing while it holds the shape you gave it. */
export function LiquidMetalShader({ ref, className, children, paused, ...look }: LiquidMetalShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#d9d6d0]", className)}
      paused={paused}
      poster={poster}
      layers={
        <LiquidMetal
          turbulence={0.9}
          ripple={3}
          speed={0.5}
          dispersion={0.4}
          shape={{ type: "metaballs3D", balls: 5, ballRadius: 0.16, spread: 0.2, blend: 0.14, speed: 0.6 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LiquidMetalShader;
