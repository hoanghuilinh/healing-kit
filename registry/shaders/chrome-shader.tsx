"use client";

import type { ComponentProps } from "react";
import { Chrome } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAABwBACdASoYABIAPpE+mUilo6KhMBgIALASCWcAyRAQ8CaSuXyoCRNV5WLCgAD++urQ2RBnUv2YF6j2k7g/fgMqqlryteu+B5ISVXdTStYGOdP4sfnOAc80Yafkc+rF5dnfRj4FZ3CsKyOnJRpLbZ6dlL4pfdMdJgAAAA==";

type Look = Omit<ComponentProps<typeof Chrome>, "ref" | "children">;

export interface ChromeShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Polished chrome in a photo studio, with a hint of amber and ice where the reflections break. */
export function ChromeShader({ ref, className, children, paused, ...look }: ChromeShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0f1013]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Chrome
          curvature={0.8}
          waviness={0.3}
          shape={{ type: "blob3D", radius: 0.31, wobble: 0.08, wobbliness: 4, speed: 0.6 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ChromeShader;
