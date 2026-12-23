"use client";

import type { ComponentProps } from "react";
import { BrushedMetal } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof BrushedMetal>, "ref" | "children">;

export interface BrushedMetalShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Metal combed in one direction, so the light smears into long streaks. Steel here, brass with two colors changed. */
export function BrushedMetalShader({ ref, className, children, paused, ...look }: BrushedMetalShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#1a1c20]", className)}
      paused={paused}
      poster={poster}
      layers={
        <BrushedMetal
          lightColor="#f2dcc0"
          darkColor="#3a2415"
          brushAngle={90}
          anisotropy={0.6}
          environment={1.5}
          shape={{
            type: "torus3D",
            radius: 0.27,
            tube: 0.12,
            rotX: 58,
            rotY: { type: "auto-animate", mode: "ping-pong", outputMin: -24, outputMax: 24, speed: 0.3 },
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
export default BrushedMetalShader;
