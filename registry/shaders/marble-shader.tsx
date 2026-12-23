"use client";

import type { ComponentProps } from "react";
import { Marble } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof Marble>, "ref" | "children">;

export interface MarbleShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Dark green stone with pale veins, the kind old banks are made of. The veins shift if you watch long enough. */
export function MarbleShader({ ref, className, children, paused, ...look }: MarbleShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Marble colorA="#103c34" colorB="#0a2a25" colorC="#e8d9b0" scale={2} turbulence={16} speed={0.02} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default MarbleShader;
