"use client";

import type { ComponentProps } from "react";
import { Swirl } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof Swirl>, "ref" | "children">;

export interface SwirlShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Two paints that have been stirred once and are still deciding. */
export function SwirlShader({ ref, className, children, paused, ...look }: SwirlShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Swirl colorA="#0f5e6b" colorB="#f3b36a" speed={0.7} detail={1.6} blend={46} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SwirlShader;
