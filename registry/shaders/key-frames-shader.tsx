"use client";

import type { ComponentProps } from "react";
import { Blob, KeyFrames } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAACQBQCdASoYABIAPqVAmkmmI6KhN/qoAMAUiWwAnTLeunjfTswFUGQQIw4AqdMVreYGZzNa+AD++FH+T1kgWPEp62xWvEdU+CXpbjIrBGuJ5kanTmgB1fYrOiTNjgVrGwa5k98oSEZ1anl/LE+Co/vCNvkPXMBHZ6tKaGFlweu+8FnAMW8Reezi8ZznU1/X6F9UtOvNJBrfOcxqJ+njaQAA";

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
