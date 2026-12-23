"use client";

import type { ComponentProps } from "react";
import { Plasma } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof Plasma>, "ref" | "children">;

export interface PlasmaShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Folds of light that fold again, like embers under a thin crust. */
export function PlasmaShader({ ref, className, children, paused, ...look }: PlasmaShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Plasma density={1.4} speed={1} intensity={2} warp={0.5} balance={56} colorA="#ff6a24" colorB="#14030a" {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PlasmaShader;
