"use client";

import type { ComponentProps } from "react";
import { Truchet } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRogAAABXRUJQVlA4IHwAAADwAwCdASoYABIAPpFCnEolo6KhqAgAsBIJZy9b9/rAAJN0EQ2QFVVQAP7wumt7lorAvAmfsORK/4PQgS9V6ls4Rl3bj5L2ZmTMbeiqQAUgNihJVrNt+pCzB7StkRvNcgXQM1GcM1xBwhATRga6u2V0cJ2NEbv2xQoCcAAA";

type Look = Omit<ComponentProps<typeof Truchet>, "ref" | "children">;

export interface TruchetShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Quarter circles dropped at random that still join up into one long wandering line. */
export function TruchetShader({ ref, className, children, paused, ...look }: TruchetShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Truchet colorA="#f5e3c8" colorB="#d1495b" cells={9} thickness={14} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default TruchetShader;
