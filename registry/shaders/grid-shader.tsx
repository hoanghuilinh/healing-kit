"use client";

import type { ComponentProps } from "react";
import { Grid } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAACQAwCdASoYABIAPpFCnEolo6KhqAgAsBIJZQC7LoAAQEKfgqhgAP7tkD/kkermHJ+vgCnJ8i40Zd7PVsMBywiROtEmAAAA";

type Look = Omit<ComponentProps<typeof Grid>, "ref" | "children">;

export interface GridShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Thin ruled lines, like graph paper or a blueprint. Lay it over anything. */
export function GridShader({ ref, className, children, paused, ...look }: GridShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#1c4a86]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Grid color="#ffffff4d" cellColor="#ffffff14" cells={12} thickness={1} variation={0.6} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GridShader;
