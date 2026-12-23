"use client";

import type { ComponentProps } from "react";
import { GradientMap, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/dunes.webp";

type Look = Omit<ComponentProps<typeof GradientMap>, "ref" | "children">;

export interface GradientMapShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Reads how light each part is and gives it a new color. The gradient keeps sliding through. */
export function GradientMapShader({ ref, className, children, paused, src = photo, alt, ...look }: GradientMapShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <GradientMap
            palette="custom"
            colorLow="#12305a"
            colorMid="#e2574c"
            colorHigh="#ffe6a8"
            speed={0.08}
            contrast={1.2}
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GradientMapShader;
