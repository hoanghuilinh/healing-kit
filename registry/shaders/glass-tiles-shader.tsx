"use client";

import type { ComponentProps } from "react";
import { GlassTiles, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/tide.webp";

type Look = Omit<ComponentProps<typeof GlassTiles>, "ref" | "children">;

export interface GlassTilesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** A wall of glass blocks. Each one bends its own small piece of the view. */
export function GlassTilesShader({ ref, className, children, paused, src = photo, alt, ...look }: GlassTilesShaderProps) {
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
          <GlassTiles intensity={5} tileCount={11} roundness={0.4} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GlassTilesShader;
