"use client";

import type { ComponentProps } from "react";
import { Spiral } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRr4AAABXRUJQVlA4ILIAAABQBQCdASoYABIAPoUylUelIqIhN/qoAKAQiWgAsR80NbApR/VWMuzqiHhBlklu/kuujwAA/vspb+t5oS0zKUK3e1kH8h4veQkPXBUhDygFn3V+T1X+hHqYk9kgThjmwPJrQAUtZFKEauZ3OpZSx8yY8USj9axdUjM0PG8yY/vwxWic8lqTqh9fne4Mo0+Z1OMzOtAyzVfNieGzpnU+TGh/tuUSICoqgRY8ChJD3wID0AAA";

type Look = Omit<ComponentProps<typeof Spiral>, "ref" | "children">;

export interface SpiralShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A spiral that turns without getting anywhere. Slow it down before you stare at it. */
export function SpiralShader({ ref, className, children, paused, ...look }: SpiralShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Spiral colorA="#c93b2b" colorB="#fbeedb" speed={0.4} scale={0.8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SpiralShader;
