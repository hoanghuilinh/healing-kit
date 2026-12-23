"use client";

import type { ComponentProps } from "react";
import { DiamondGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRtwAAABXRUJQVlA4INAAAADQBQCdASoYABIAPpE+nEkloyMhKAqosBIJZTuHJ9c/XgUpL7JIlEVABCOB3nEmmOZhfniaRzQAAP7iUGjUtwiDP8D011fLFKjVGzi+aNHke/5gcp7Pwy1+wUOo4x61jVVDET+gYUn67xaYoeAVoMV0CTSP6+dg1BI7RB5ig0P7QgvIDXmITBZcvrzHQey+I2ALHpsiKay0wvxlzNgKLJZllxq4lOFQT2h00tPC5aNoVmPv4suzQlcYCmJyKHK6dH7pfun7Tqcd8xOdIaaSAAAA";

type Look = Omit<ComponentProps<typeof DiamondGradient>, "ref" | "children">;

export interface DiamondGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A gradient that grows outward in diamonds. Repeat it and it becomes a tile. */
export function DiamondGradientShader({ ref, className, children, paused, ...look }: DiamondGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <DiamondGradient colorA="#ffcf8a" colorB="#54203f" size={0.36} repeat={3} roundness={0.12} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DiamondGradientShader;
