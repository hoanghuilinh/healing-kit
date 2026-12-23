"use client";

import type { ComponentProps } from "react";
import { Heatmap } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqYAAABXRUJQVlA4IJoAAABwBACdASoYABIAPrVOoEsnJCMhsBgIAOAWiWUAwoPwBj2hvtncGmpvMwSx0AD++RDvXDfim0gP5SzjuZnjdP/pid3OEY8WA2gpVBsA3PB6qMjzTfEbt3LcEIiYXbvXJIcXONsTl9lqBjFSY8nppsXxaAqZQ9R6EETsLik5Vbff/hr/IVo6l9jfeeolbqBOZ9XoX50pArpOWYAA";

type Look = Omit<ComponentProps<typeof Heatmap>, "ref" | "children">;

export interface HeatmapShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Heat moving through a shape, as a thermal camera would see it. */
export function HeatmapShader({ ref, className, children, paused, ...look }: HeatmapShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#02010f]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Heatmap
          innerGlow={0.6}
          outerGlow={0.35}
          contour={0.6}
          shape={{ type: "flowerSDF", radius: 0.36, sides: 6, innerRatio: 0.5 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default HeatmapShader;
