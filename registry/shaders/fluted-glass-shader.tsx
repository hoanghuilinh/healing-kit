"use client";

import type { ComponentProps } from "react";
import { FlutedGlass, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof FlutedGlass>, "ref" | "children">;

export interface FlutedGlassShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Ribbed glass, the kind in old office doors, standing in front of your picture. */
export function FlutedGlassShader({ ref, className, children, paused, src = photo, alt, ...look }: FlutedGlassShaderProps) {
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
          <FlutedGlass frequency={12} refraction={3} softness={0.7} aberration={0.5} highlight={0.35} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FlutedGlassShader;
