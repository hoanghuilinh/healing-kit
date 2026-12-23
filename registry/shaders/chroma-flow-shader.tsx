"use client";

import type { ComponentProps } from "react";
import { ChromaFlow, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoAAAABXRUJQVlA4IHQAAABwBQCdASoYABIAPrVKnkonJCKhsAgA4BaJYgCdMuxKQv7D0RKPm1cYhJUOJmtfVqpenxAAAP7vksLKVwcOrjL4IRT4g9D/Phvcucng24dfESh6VEr3HNdrMode3H5XL9l6Y5bZv2od6kB0mlM49RAcMHewAA==";

type Look = Omit<ComponentProps<typeof ChromaFlow>, "ref" | "children">;

export interface ChromaFlowShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Liquid color that runs after the pointer, a different one for each direction. */
export function ChromaFlowShader({ ref, className, children, paused, ...look }: ChromaFlowShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#1a1030]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#1a1030" />
          <ChromaFlow
            baseColor="#e4572e"
            upColor="#ffcf70"
            downColor="#7a2f6b"
            leftColor="#2bb3a3"
            rightColor="#ff7a59"
            intensity={1.1}
            radius={3.4}
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ChromaFlowShader;
