"use client";

import type { ComponentProps } from "react";
import { ChromaFlow, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAABQBQCdASoYABIAPpE6mUgloyKhKA1QsBIJQBYj5lv6McgEAt059P35lewEed4yIGPKyAAA/vGmhQeC1L3j/EfjLKvBHw+HVGoxrkchrT4KGUeNvZPgGqJOZlQ8luP5D9oDvTrXKby5VD+EJnq4wks9rIKLxP9YaLxLSq/Z/FnXO+lVxW632Vpj/IacAmGobr1ePD8k/TQiaj/3wldCAAAA";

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
