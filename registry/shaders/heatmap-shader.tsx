"use client";

import type { ComponentProps } from "react";
import { Heatmap } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAACwBACdASoYABIAPpE8mUiloyKhMBgIALASCWUAxn2lr50pvtkRPe79XhaGA14AAP78R2bO8fa9HteDbzbxJrE0GT2Ml7Epwh9RivN+wbxVJwEuVrJF4ioVXbGFKdxlUhM6d6wVe22OWfUQ4jlw26+uSdB3RB5+TXTLtH2qWf+P39Kj1fPulLX8QvwHqIx1k6feahR9/TtxhJuAXWNeKKnwwcalZM6SeAstwAUAAAA=";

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
