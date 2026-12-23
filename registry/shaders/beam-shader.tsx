"use client";

import type { ComponentProps } from "react";
import { Beam } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpYAAABXRUJQVlA4IIoAAAAwBACdASoYABIAPpE6l0eloyIhMAgAsBIJZwDLLYs232xo4U648sCeHAAA/vtl48953Q0VbnaolDks5OIbm3cRefJ/Grh+ix4AQxZLn3rEB0ln2hGs0cc7zmIliVYTpAGiU3BNU3fnAgi9juuVxSAnWz+y604AbVZ/nYomCQ40WZwVrU174kAAAAA=";

type Look = Omit<ComponentProps<typeof Beam>, "ref" | "children">;

export interface BeamShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** One soft beam between two points. Give each end its own width and softness. */
export function BeamShader({ ref, className, children, paused, ...look }: BeamShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0b0710]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Beam
          startPosition={{ x: 0.12, y: 0.82 }}
          endPosition={{ x: 0.86, y: 0.2 }}
          startThickness={0}
          endThickness={0.4}
          startSoftness={0.4}
          endSoftness={1.2}
          insideColor="#fff0cf"
          outsideColor="#ff5a1f"
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BeamShader;
