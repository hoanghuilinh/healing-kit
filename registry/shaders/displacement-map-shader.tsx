"use client";

import type { ComponentProps } from "react";
import { DisplacementMap, ImageTexture, WorleyNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/arches.webp";

type Look = Omit<ComponentProps<typeof DisplacementMap>, "ref" | "children">;

export interface DisplacementMapShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Uses one layer to push another around. Here noise you cannot see makes the picture look like it is behind bathroom glass. */
export function DisplacementMapShader({ ref, className, children, paused, src = photo, alt, ...look }: DisplacementMapShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <WorleyNoise id="bumps" visible={false} colorA="#000000" colorB="#ffffff" scale={7} speed={0.3} />
          {/* A hair larger than the frame, or stretched edges come out empty at some sizes. */}
          <ImageTexture url={src} objectFit="cover" transform={{ scale: 1.002 }} />
          <DisplacementMap source="bumps" amount={0.16} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DisplacementMapShader;
