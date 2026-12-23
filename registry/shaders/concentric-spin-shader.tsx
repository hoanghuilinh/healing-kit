"use client";

import type { ComponentProps } from "react";
import { ConcentricSpin, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/arches.webp";

type Look = Omit<ComponentProps<typeof ConcentricSpin>, "ref" | "children">;

export interface ConcentricSpinShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Cuts the picture into rings and turns each one at its own speed. */
export function ConcentricSpinShader({ ref, className, children, paused, src = photo, alt, ...look }: ConcentricSpinShaderProps) {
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
          <ConcentricSpin intensity={46} rings={7} speed={0.4} speedRandomness={0.7} smoothness={0.02} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ConcentricSpinShader;
