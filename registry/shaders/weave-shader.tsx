"use client";

import type { ComponentProps } from "react";
import { Weave } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRsoAAABXRUJQVlA4IL4AAACwBQCdASoYABIAPrVSok0nJKMiKAgA4BaJZTuHJ8KtXGATA2vXYeT/D7MYItqSGW2E/lGRjQAA/u5fwWhyXQjKedkWegQmQ7NaeV2WjTl4copx2Lh7gu7BIpmIBvpAiH+oSIY//VVPX43e6OfzVR3MFr545tPTT2hkeeXE8w02iFw2wio1xvd8NFby5oe4f2ygHAztCOgwmdNFU2f96s7LFWeOL3664yVcPdwmIggJ+ZBQYlNWQ+O3YF+84AAA";

type Look = Omit<ComponentProps<typeof Weave>, "ref" | "children">;

export interface WeaveShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Over, under, over, under. Two threads, with the shadow where they cross. */
export function WeaveShader({ ref, className, children, paused, ...look }: WeaveShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Weave colorA="#efe2cb" colorB="#c98d5e" cells={14} gap={0.12} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WeaveShader;
