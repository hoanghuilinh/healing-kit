"use client";

import type { ComponentProps } from "react";
import { ImageTexture, RectangularCoordinates } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof RectangularCoordinates>, "ref" | "children">;

export interface RectangularCoordinatesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Cuts a round picture open and rolls it out flat, like peeling an orange in one strip. */
export function RectangularCoordinatesShader({ ref, className, children, paused, src = photo, alt, ...look }: RectangularCoordinatesShaderProps) {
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
          <RectangularCoordinates scale={0.9} edges="mirror" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RectangularCoordinatesShader;
