"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Posterize } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/lamp.webp";

type Look = Omit<ComponentProps<typeof Posterize>, "ref" | "children">;

export interface PosterizeShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Leaves only a handful of tones, so the picture reads like a screen print. */
export function PosterizeShader({ ref, className, children, paused, src = photo, alt, ...look }: PosterizeShaderProps) {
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
          <Posterize intensity={6} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PosterizeShader;
