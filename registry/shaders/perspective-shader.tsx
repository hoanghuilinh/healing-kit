"use client";

import type { ComponentProps } from "react";
import { Checkerboard, Perspective } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRgABAABXRUJQVlA4IPQAAACwBgCdASoYABIAPrVOokwnJCMiKAqo4BaJYjuCCx/NYdZ6i+Ai49tR6YAPO+zbkrvDKIjOMdkXeM9pDLx30AD+6rC+cPudcIILs5i/LLafw1KVA9NyAN5h0vZP/uevb+v513NN9VKRwLXkU/2q/97/j/+O79+Bk3I/F3Ge/JKpI7HwElPDfR6M43TPr69w7be52u9Z/0W7EB9blz+VZcWB/uiP8g7sg8t+idlfP9rZ9Rp/Sb6uE0zsK5eX6edEkuk++w+BZMyl2U8DylOdLwPKWesyf/OHaVxsdEp4lEAZ3KLifjkDhAFXpa65MogTpyahAAAA";

type Look = Omit<ComponentProps<typeof Perspective>, "ref" | "children">;

export interface PerspectiveShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Lays whatever is below it flat and tilts it away, all the way to the horizon. */
export function PerspectiveShader({ ref, className, children, paused, ...look }: PerspectiveShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f3b27a]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <Checkerboard colorA="#f8ead2" colorB="#b5452c" cells={22} />
          <Perspective tilt={64} pan={0} zoom={1.6} offset={{ x: 0.5, y: 0.5 }} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PerspectiveShader;
