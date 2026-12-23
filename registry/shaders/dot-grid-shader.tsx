"use client";

import type { ComponentProps } from "react";
import { DotGrid } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAAAwAwCdASoYABIAPpFCnEolo6KiKAgAsBIJaWuVWVuLCOsAAP71s6TcLtDDr+/sTOYSTP7CHwMP+Lf/NaSQxOIWFgAAAA==";

type Look = Omit<ComponentProps<typeof DotGrid>, "ref" | "children">;

export interface DotGridShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A quiet grid of dots. Some of them blink, and never the same ones twice in a row. */
export function DotGridShader({ ref, className, children, paused, ...look }: DotGridShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0c1220]", className)}
      paused={paused}
      poster={poster}
      layers={
        <DotGrid color="#ffcf8a" density={22} dotSize={0.34} twinkle={0.8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DotGridShader;
