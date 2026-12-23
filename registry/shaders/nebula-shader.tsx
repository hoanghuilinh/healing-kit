"use client";

import type { ComponentProps } from "react";
import { Nebula } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRowAAABXRUJQVlA4IIAAAABwBACdASoYABIAPpE8mEiloyIhMBgIALASCWcAvzgQ3ky+i5EOIyM8PDBUAAD++90lXJCK/3+DYEWdDRzczQHb1VBcNUtwvvqm9EXQwXCug8Yu3kHLCdOUYBWqrvuB4PwaMAqh1C8jSKPQNL7iSPNVsCe9PzHzZrHfK564/AAAAA==";

type Look = Omit<ComponentProps<typeof Nebula>, "ref" | "children">;

export interface NebulaShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Clouds of gas and a few stars, sealed inside polished glass. */
export function NebulaShader({ ref, className, children, paused, ...look }: NebulaShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#05060d]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Nebula
          coreColor="#ffd9a0"
          gasColor="#e2543f"
          veilColor="#14506b"
          stars={0.35}
          glow={0.2}
          cavity={0.45}
          dust={0.7}
          gasScale={0.45}
          shape={{ type: "sphere3D", radius: 0.38 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default NebulaShader;
