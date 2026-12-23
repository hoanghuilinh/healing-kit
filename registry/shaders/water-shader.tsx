"use client";

import type { ComponentProps } from "react";
import { Water } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpYAAABXRUJQVlA4IIoAAADQBACdASoYABIAPo08l0elI6IhMBgMAKARiWQAsQyregBTwBeoAwfV9myn4dqBUAD++hWNjmb+udHuEHuwUeFpy8VCnaZUOBLfUlZjuMD0XJej45CxXrmMw5xVkPnChmejE3l7HhzLAiU01zhkkUU9KzOQpV5cxNGHPDrWtrDv+65rmaV99vBUAAA=";

type Look = Omit<ComponentProps<typeof Water>, "ref" | "children">;

export interface WaterShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Water with weight to it: deeper color where it is thick, foam where the waves break. */
export function WaterShader({ ref, className, children, paused, ...look }: WaterShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f4ecdd]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Water
          waterColor="#1ba7c4"
          clarity={0.5}
          foam={0.35}
          caustics={0.4}
          shape={{ type: "sphere3D", radius: 0.38 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WaterShader;
