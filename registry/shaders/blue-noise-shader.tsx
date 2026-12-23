"use client";

import type { ComponentProps } from "react";
import { BlueNoise, LinearGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAABwAwCdASoYABIAPpE4mEkloyIhMBgIALASCWMAAC51fvarL9AA/vTqemiVk6//X3lDsTIf+U9MoPqx5+Jpod7MPBp+lRoHntcrEabUAAA=";

type Look = Omit<ComponentProps<typeof BlueNoise>, "ref" | "children">;

export interface BlueNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Even, sandy speckle with no clumps and no gaps. Laid over a gradient, it looks printed. */
export function BlueNoiseShader({ ref, className, children, paused, ...look }: BlueNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <LinearGradient colorA="#f6d9a8" colorB="#d3533c" start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} />
          <BlueNoise colorA="#ffffff" colorB="#3d1420" grain={3} opacity={0.5} blendMode="overlay" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BlueNoiseShader;
