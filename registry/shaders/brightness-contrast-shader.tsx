"use client";

import type { ComponentProps } from "react";
import { BrightnessContrast, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/cup.webp";

type Look = Omit<ComponentProps<typeof BrightnessContrast>, "ref" | "children">;

export interface BrightnessContrastShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The two sliders everyone reaches for first. */
export function BrightnessContrastShader({ ref, className, children, paused, src = photo, alt, ...look }: BrightnessContrastShaderProps) {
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
          <BrightnessContrast brightness={0.06} contrast={0.42} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BrightnessContrastShader;
