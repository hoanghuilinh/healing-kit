"use client";

import type { ComponentProps } from "react";
import { Checkerboard, Perspective } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRgwBAABXRUJQVlA4IAABAACwBgCdASoYABIAPpE+m0kloyKhKAqosBIJYgCdM1ogBlVWmAdHoRvnx7/QGkqh2TWS7WZBBoyqBOLt/3InIAD+7T1g9cPS0NzGkgY6LlMyFR6145UXUdjy6+1IAWtedw9HzEu0VbN4zS4b7vvh91c/t6t6vXm+9ga3CF0qa5mPzOOWY4+bJcb8TjNf+XPeemi3KVjTKtJ8nu3ufBl9zJiOOEnCD2Ofnw67n+ulNf+0zPONogyf/+KZEatkch6aZESrY2knfQuT3nnn8Dg1RCUx+E9B5EMZ4T0HkQ/0FOx9v2W4eVbon7xbBP4SJ/yIbGABG0+WH8HXk1JyLHk1CAAA";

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
