"use client";

import type { ComponentProps } from "react";
import { DropShadow, Flower, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnQAAABXRUJQVlA4IGgAAADwAwCdASoYABIAPpE+mEilo6IhMBgIALASCWMAuy/UgOjTyyOl2nOgAP7zc5sGxONmFTFkj3E9Iv3Ut4IX+CpVd5VlkyifnLyDCuerXf+X4rOYnvI2aibVUNwwWrRINJq2hmMZOAAAAA==";

type Look = Omit<ComponentProps<typeof DropShadow>, "ref" | "children">;

export interface DropShadowShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A soft shadow that follows the outline of whatever is inside it, holes and all. */
export function DropShadowShader({ ref, className, children, paused, ...look }: DropShadowShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f0c9a4" />
          <DropShadow color="#6b2a12" distance={0.07} angle={125} blur={9} intensity={0.6} {...look}>
            <Flower color="#fff6e6" radius={0.4} sides={9} innerRatio={0.6} />
          </DropShadow>
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DropShadowShader;
