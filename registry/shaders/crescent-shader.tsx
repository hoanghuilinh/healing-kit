"use client";

import type { ComponentProps } from "react";
import { Crescent, FilmGrain, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRp4AAABXRUJQVlA4IJIAAABQBACdASoYABIAPpE4mUkloyIhMBgIALASCUAXYDFwzf3z1Y3fbDXLmZqgAP73eYq7WhvpT37q6nL36ZbROJV0z6nF7uUi18FP0fbpHLh27ScUljqI59Pc7Qarp4o2t0RS1+z4iZODnHUsPr9H09XEPY3d3mXmNqya8wR2jodewz7r3HPjoD2DCzHolYGtBYQAAA==";

type Look = Omit<ComponentProps<typeof Crescent>, "ref" | "children">;

export interface CrescentShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A circle with a bite taken out of it. Move the bite and the moon wanes. */
export function CrescentShader({ ref, className, children, paused, ...look }: CrescentShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#1b2a4a" />
          <Crescent color="#ffd98a" radius={0.34} innerRatio={0.86} offset={0.16} rotation={325} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CrescentShader;
