"use client";

import type { ComponentProps } from "react";
import { BlockNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof BlockNoise>, "ref" | "children">;

export interface BlockNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Soft squares that melt into each other, like camouflage that will not sit still. */
export function BlockNoiseShader({ ref, className, children, paused, ...look }: BlockNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <BlockNoise
          stops={[
            { color: "#12302c", position: 0.28 },
            { color: "#2f6b5a", position: 0.42 },
            { color: "#c9d8a4", position: 0.58 },
            { color: "#f4efd9", position: 0.74 },
          ]}
          scale={1.6}
          contrast={0.6}
          speed={0.6}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BlockNoiseShader;
