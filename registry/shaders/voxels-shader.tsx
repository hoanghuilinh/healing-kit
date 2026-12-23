"use client";

import type { ComponentProps } from "react";
import { Voxels } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqgAAABXRUJQVlA4IJwAAAAQBQCdASoYABIAPrVKnUmnJCKhMAgA4BaJagCxHyYA8QAuzMClIgs3CS+Vo9eNPGJgAP7vw6DflPPSNELHkw/bs2VVEoceaAgzrJIZSP3KflkMNZNtEIdZI5512o+J/QX/s6siSl80a71tRXbes9aCIHGb8iglD/FwfK5g2bl505JsUPT7Lly72cGs0nGv1W4+l8rkxfBEDBSAAAA=";

type Look = Omit<ComponentProps<typeof Voxels>, "ref" | "children">;

export interface VoxelsShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Any shape, rebuilt from little lit cubes. A flat shape turns into pixel art. */
export function VoxelsShader({ ref, className, children, paused, ...look }: VoxelsShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#bfe0dc]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Voxels
          colorA="#ff8a5c"
          colorB="#b5304a"
          voxelSize={0.038}
          voxelShape="rounded"
          bevel={0.16}
          shape={{
            type: "torus3D",
            radius: 0.26,
            tube: 0.12,
            rotX: 58,
            rotY: { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.1, easing: "linear" },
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
export default VoxelsShader;
