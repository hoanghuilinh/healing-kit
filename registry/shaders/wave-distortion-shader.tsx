"use client";

import type { ComponentProps } from "react";
import { ImageTexture, WaveDistortion } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/arches.webp";

type Look = Omit<ComponentProps<typeof WaveDistortion>, "ref" | "children">;

export interface WaveDistortionShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Sends waves through the picture, from a slow swell to a hard zigzag. */
export function WaveDistortionShader({ ref, className, children, paused, src = photo, alt, ...look }: WaveDistortionShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          {/* A hair larger than the frame, or stretched edges come out empty at some sizes. */}
          <ImageTexture url={src} objectFit="cover" transform={{ scale: 1.002 }} />
          <WaveDistortion strength={0.2} frequency={2.2} speed={0.9} angle={0} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WaveDistortionShader;
