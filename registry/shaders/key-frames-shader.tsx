"use client";

import type { ComponentProps } from "react";
import { Blob, KeyFrames } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRsAAAABXRUJQVlA4ILQAAABwBQCdASoYABIAPoUylEelIqIhN/qoAKAQiWgAuy/WRK4qoE/uaiqji/3pLzwfotmdZ5zwAP77bZOd+4YA/BJxLM38wOvoEyjcjuyAKczKVl9/z7To6+rVse7c/veTtCqwQHvzaJp9lp858+mC2LMKSZcpyflT3RmPz0gHosviMcxtPjEOycCRmzFY1tD2Z4XildNQv0DmtUg5/Nq0DP+FBr1WN4hAZf8T3p7WACJbLMgAAAA=";

type Look = Omit<ComponentProps<typeof KeyFrames>, "ref" | "children">;

export interface KeyFramesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Little trackers lock on to whatever moves and leave a trail of keyframes, like a video editor at work. */
export function KeyFramesShader({ ref, className, children, paused, ...look }: KeyFramesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#101418]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <Blob colorA="#ffb65c" colorB="#c43b52" size={0.5} deformation={0.9} speed={1.4} />
          <KeyFrames trackers={16} threshold={0.3} markerColor="#7df0a0" keyframeColor="#ffd45c" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default KeyFramesShader;
