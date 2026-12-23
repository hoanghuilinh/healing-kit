"use client";

import type { ComponentProps } from "react";
import { Stripes } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnYAAABXRUJQVlA4IGoAAAAwBACdASoYABIAPpFCm0olo6IhqAgAsBIJQBYjeF8lCPAPsAC3OYtBEjAA/sRqBo0cTUuVhQsdbhTXl69umSBetVTff7cIqudCwy7er8Te0CWAiaNlsG9/roGn6VGgeafUBhHwuSN7AAAA";

type Look = Omit<ComponentProps<typeof Stripes>, "ref" | "children">;

export interface StripesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Even stripes at any angle, still or on the move. These belong over a cafe door. */
export function StripesShader({ ref, className, children, paused, ...look }: StripesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Stripes colorA="#c8442f" colorB="#fdf1dd" angle={90} density={7} speed={0} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default StripesShader;
