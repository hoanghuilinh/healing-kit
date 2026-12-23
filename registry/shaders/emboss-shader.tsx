"use client";

import type { ComponentProps } from "react";
import { Emboss, Paper, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAABwAwCdASoYABIAPpFAmUmlo6IhKAqosBIJZwAALnRf2j5tOEAA/vi3P3xFinVKHddn2+9oAcqLLQwFazAtpTfP0NGn4WKvTXlldJyJ++GIhWUpVgTgAAAA";

type Look = Omit<ComponentProps<typeof Emboss>, "ref" | "children">;

export interface EmbossShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Presses a shape into whatever is under it, or lifts it out. Paper, leather, a wall. */
export function EmbossShader({ ref, className, children, paused, ...look }: EmbossShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#efe3cf" />
          <Paper roughness={0.45} grainScale={0.8} />
          <Emboss
            depth={-0.8}
            lightAngle={235}
            lightIntensity={0.9}
            shadowIntensity={0.5}
            shape={{ type: "flowerSDF", radius: 0.36, sides: 8, innerRatio: 0.55 }}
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
export default EmbossShader;
