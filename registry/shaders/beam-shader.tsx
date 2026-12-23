"use client";

import type { ComponentProps } from "react";
import { Beam } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRowAAABXRUJQVlA4IIAAAADwAwCdASoYABIAPrVInkmnJCKhMAgA4BaJZwDKtCHf4OwkWyXjYh5IAP74SG1t9Wg6GjXfSXC2xTvXcvXR442Zkm55vwIkyXrWohveMWmbPfbd2U/Lfwc8Sg0oQXH7uxP6KyKlwJ3jfkFtXa1ORU5r1iWUESMrW/ZiaTMVAAAAAA==";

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
