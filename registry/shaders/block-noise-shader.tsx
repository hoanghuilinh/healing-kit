"use client";

import type { ComponentProps } from "react";
import { BlockNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRioBAABXRUJQVlA4IB4BAAAQBgCdASoYABIAPpFAmUmlo6IhKAqosBIJQBOmXZ/u7twkgDovFRx2m2Bm2V3mG/AjlZ0nfO6jYFAA/ut5843f2XoepXt8Q0OsLh04s0OSb8Me/vVT3fC/qe7YeTO8uWOqkBAeH+d67z8j/2O4/DqzH7D9Hk90MwgiXIjaYf3vfaBfps+sqD4DDBRh5+nIiPezse/RocuuaZYDfFdW4/i9eI8Yy49KpgpxXTczLshZTzh4YKIUxFztsdEdqpkCpr2ytaE3+kf/8k11rUaGcywCvQaXFQSMB10k8hZBO3Cl288/6640f3g9akWt69TfLzZM9yukDIue57nc6PVPfl/+JOjP43bhhY06us+G8n5J81jlHMGfEUT9XWTHkYAA";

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
