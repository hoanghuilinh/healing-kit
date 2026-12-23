"use client";

import type { ComponentProps } from "react";
import { BokehBlur, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/meadow.webp";

type Look = Omit<ComponentProps<typeof BokehBlur>, "ref" | "children">;

export interface BokehBlurShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The blur of a fast lens. Every bright spot opens into a disc, a heart or a star. */
export function BokehBlurShader({ ref, className, children, paused, src = photo, alt, ...look }: BokehBlurShaderProps) {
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
          <BokehBlur
            radius={26}
            highlightGain={10}
            highlightThreshold={0.5}
            bladeShape="circle"
            chromaticFringe={0.35}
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
export default BokehBlurShader;
