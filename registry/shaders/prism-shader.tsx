"use client";

import type { ComponentProps } from "react";
import { Prism } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpIAAABXRUJQVlA4IIYAAACQBACdASoYABIAPqlGnEmmI6KhMAwAwBUJQBlFEAA6trqVXL2sZKhGqFqWLOAA/vm/mq4SfbCm/jWk+axPKqo1PYFzZtJN+Zq03ed1Vepkszi+Ht4YnmVGhhRfTFMkKH+UnY33OrR6W9jSm8IsH5epGiS9EKZIuZFJ/aiB4glfg8nNs0fAAA==";

type Look = Omit<ComponentProps<typeof Prism>, "ref" | "children">;

export interface PrismShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** White light goes in, every color comes out. The fan turns slowly as you watch. */
export function PrismShader({ ref, className, children, paused, ...look }: PrismShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0a0a0c]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Prism
          position={{ x: 0.06, y: 0.3 }}
          splitPosition={{ x: 0.42, y: 0.5 }}
          beamWidth={0.03}
          spread={0.8}
          intensity={1.8}
          endFalloff={0.9}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PrismShader;
