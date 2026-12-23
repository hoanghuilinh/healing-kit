"use client";

import type { ComponentProps } from "react";
import { SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAABQAwCdASoYABIAPpFCnEolo6KhqAgAsBIJZQDM/oAATmTwAAD8yv+tVCp4A9//JT+S7pW2byL8AAAA";

type Look = Omit<ComponentProps<typeof SolidColor>, "ref" | "children">;

export interface SolidColorShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** One flat color. It is the floor that every other layer stands on. */
export function SolidColorShader({ ref, className, children, paused, ...look }: SolidColorShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <SolidColor color="#e4572e" {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SolidColorShader;
