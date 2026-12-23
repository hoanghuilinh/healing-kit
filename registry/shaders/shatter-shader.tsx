"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Shatter } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

type Look = Omit<ComponentProps<typeof Shatter>, "ref" | "children">;

export interface ShatterShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Your picture behind broken glass. The pieces near the pointer shift and catch the light. */
export function ShatterShader({ ref, className, children, paused, src = photo, alt, ...look }: ShatterShaderProps) {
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
          <Shatter
            crackWidth={1.4}
            intensity={9}
            radius={0.7}
            chromaticSplit={1.6}
            refractionStrength={7}
            shardLighting={0.2}
            seed={7}
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ShatterShader;
