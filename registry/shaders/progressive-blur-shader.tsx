"use client";

import type { ComponentProps } from "react";
import { ImageTexture, ProgressiveBlur } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

type Look = Omit<ComponentProps<typeof ProgressiveBlur>, "ref" | "children">;

export interface ProgressiveBlurShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Sharp at one end, melting at the other. Made for captions at the bottom of a photo. */
export function ProgressiveBlurShader({ ref, className, children, paused, src = photo, alt, ...look }: ProgressiveBlurShaderProps) {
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
          <ProgressiveBlur intensity={78} angle={90} center={{ x: 0.5, y: 0.36 }} falloff={0.5} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ProgressiveBlurShader;
