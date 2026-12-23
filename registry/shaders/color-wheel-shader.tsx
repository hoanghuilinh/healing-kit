"use client";

import type { ComponentProps } from "react";
import { ColorWheel } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnQAAABXRUJQVlA4IGgAAADwBACdASoYABIAPqlEnUm/o6MhMAwD8BUJZgCsMyX86CWi2tTkWeipOepMrk8pq9AA/o07ToEltFf/sW9nvZxb/+CuPSKY8gElJNEC3VS3vElBitZyZMoDggAwecWosB+9qquYfXeAAA==";

type Look = Omit<ComponentProps<typeof ColorWheel>, "ref" | "children">;

export interface ColorWheelShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Colors that follow each other across the screen forever. All of the rainbow, or three of your own. */
export function ColorWheelShader({ ref, className, children, paused, ...look }: ColorWheelShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <ColorWheel
          mode="custom"
          colorA="#ff6f4e"
          colorB="#ffd37a"
          colorC="#2bb3a3"
          scale={1.7}
          angle={28}
          speed={0.06}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ColorWheelShader;
