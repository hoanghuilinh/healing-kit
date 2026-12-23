"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Vignette } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

type Look = Omit<ComponentProps<typeof Vignette>, "ref" | "children">;

export interface VignetteShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Dims the corners so the eye goes where you want it. */
export function VignetteShader({ ref, className, children, paused, src = photo, alt, ...look }: VignetteShaderProps) {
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
          <Vignette radius={0.42} falloff={0.6} intensity={0.9} center={{ x: 0.5, y: 0.55 }} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default VignetteShader;
