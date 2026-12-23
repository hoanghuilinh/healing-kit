"use client";

import type { ComponentProps } from "react";
import { Godrays, LinearGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRq4AAABXRUJQVlA4IKIAAABQBQCdASoYABIAPpE6mEkloyIhMBgIALASCWUArAAQMP4RYgg6qzMJhe/GF+J5toa5Q0AA/h5XbRTGaKQibugu1mJh/uG8Fv8Sh8z4CxR0NZ3U6Yde4sYQteJ4NKJ4NkimNXDXWmgkN6z01gGNFPGJEvcfiYs6UjCbmvlJ5yrGGO25RTHZ05jElPq6QC1qQpAu/nmmLJGUY78AWC6jA3f0AAA=";

type Look = Omit<ComponentProps<typeof Godrays>, "ref" | "children">;

export interface GodraysShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Light that falls through a gap somewhere above, with dust moving in it. */
export function GodraysShader({ ref, className, children, paused, ...look }: GodraysShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#04222b]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <LinearGradient colorA="#0f6570" colorB="#031a24" start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} />
          <Godrays
            center={{ x: 0.36, y: -0.25 }}
            density={0.24}
            intensity={0.75}
            spotty={0.8}
            speed={0.4}
            rayColor="#bff5e4"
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
export default GodraysShader;
