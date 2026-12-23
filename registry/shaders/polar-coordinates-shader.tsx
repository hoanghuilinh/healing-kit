"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Mirror, PolarCoordinates } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/night.webp";

type Look = Omit<ComponentProps<typeof PolarCoordinates>, "ref" | "children">;

export interface PolarCoordinatesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Curls a wide picture around a point until its horizon closes into a tiny planet. */
export function PolarCoordinatesShader({ ref, className, children, paused, src = photo, alt, ...look }: PolarCoordinatesShaderProps) {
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
          <Mirror angle={90} />
          <PolarCoordinates center={{ x: 0.5, y: 0.5 }} radius={1.4} edges="stretch" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PolarCoordinatesShader;
