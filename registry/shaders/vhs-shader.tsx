"use client";

import type { ComponentProps } from "react";
import { ImageTexture, VHS } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

type Look = Omit<ComponentProps<typeof VHS>, "ref" | "children">;

export interface VHSShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** A tape that has been watched too often: noise, bleeding color and a line that will not stay down. */
export function VHSShader({ ref, className, children, paused, src = photo, alt, ...look }: VHSShaderProps) {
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
          <VHS wobble={3} scanlineNoise={1} smear={1.6} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default VHSShader;
