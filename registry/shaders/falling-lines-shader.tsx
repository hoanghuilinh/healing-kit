"use client";

import type { ComponentProps } from "react";
import { FallingLines } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAAAwBACdASoYABIAPpFAmUmlo6IhKAqosBIJaV2AAB7QEb1lhpVmd+vZP+gA/vZFoLWS0pWjcHikeX5pB7EOMuVR+mLzQmnUVlqf/ViYRqN5ZGN145yf33AAAAA=";

type Look = Omit<ComponentProps<typeof FallingLines>, "ref" | "children">;

export interface FallingLinesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Thin streaks that fall at their own pace and fade behind themselves, like rain past a streetlight. */
export function FallingLinesShader({ ref, className, children, paused, ...look }: FallingLinesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#120d1c]", className)}
      paused={paused}
      poster={poster}
      layers={
        <FallingLines
          colorA="#ffd9a3"
          colorB="#ff7a4d00"
          angle={96}
          speed={0.42}
          density={22}
          trailLength={0.55}
          strokeWidth={0.12}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FallingLinesShader;
