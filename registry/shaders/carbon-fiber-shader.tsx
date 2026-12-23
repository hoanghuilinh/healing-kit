"use client";

import type { ComponentProps } from "react";
import { CarbonFiber } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAABwBACdASoYABIAPpE+mUiloyKhMBgIALASCWkAzNGK+m+1KwLi/RS212amAAD+8qIQ/BrbGGNWM+xNsNJLgrIATTUaTCpRp+0ZsfAVGScRgIH1SgAAAA==";

type Look = Omit<ComponentProps<typeof CarbonFiber>, "ref" | "children">;

export interface CarbonFiberShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Woven carbon under a clear coat. The sheen flips from thread to thread as the shape turns. */
export function CarbonFiberShader({ ref, className, children, paused, ...look }: CarbonFiberShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#3a3d42]", className)}
      paused={paused}
      poster={poster}
      layers={
        <CarbonFiber
          weaveScale={22}
          fiberSheen={1.4}
          shape={{
            type: "cube3D",
            sizeX: 0.24,
            sizeY: 0.24,
            sizeZ: 0.24,
            rounding: 0.06,
            rotX: 24,
            rotY: { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.12, easing: "linear" },
          }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CarbonFiberShader;
