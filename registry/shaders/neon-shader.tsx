"use client";

import type { ComponentProps } from "react";
import { BrickPattern, Neon } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqQAAABXRUJQVlA4IJgAAACwBACdASoYABIAPpE+mEglo6KhMBgIALASCUAWH7/8BA3trp2vCwln1imx36lAAP76+mjvtFkHmegtMA+qJGWTaLtdQb+UYbBmEHx3rXS6/RzkeWR/ya59Hz+OvkHG5a9/d58VlP5nrzs9eidJi1HvhEwaLqpj+2mhIoNlzhh/Q0WyGhOTqryjqq6qrem+WVk7ZTbfu3CAAA==";

type Look = Omit<ComponentProps<typeof Neon>, "ref" | "children">;

export interface NeonShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A bent glass tube with gas in it, and its glow on the bricks behind. */
export function NeonShader({ ref, className, children, paused, ...look }: NeonShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <BrickPattern colorBrick="#1a1210" colorMortar="#0b0706" cellsX={9} cellsY={14} mortar={0.08} variation={0.5} />
          <Neon
            color="#ff5a3c"
            secondaryColor="#ffb05c"
            glowColor="#ff4a2e"
            tubeThickness={0.24}
            intensity={2}
            glowIntensity={1.1}
            glowRadius={0.4}
            flickerSpeed={1.2}
            flickerAmount={0.16}
            shape={{ type: "heartSDF", radius: 0.32 }}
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
export default NeonShader;
