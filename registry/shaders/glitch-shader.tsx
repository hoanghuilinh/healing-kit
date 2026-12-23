"use client";

import type { ComponentProps } from "react";
import { Glitch, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/radio.webp";

type Look = Omit<ComponentProps<typeof Glitch>, "ref" | "children">;

export interface GlitchShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Tears, color bars and slipping lines, in bursts. Best kept short. */
export function GlitchShader({ ref, className, children, paused, src = photo, alt, ...look }: GlitchShaderProps) {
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
          <Glitch intensity={0.9} speed={1.4} rgbShift={12} blockDensity={12} colorBarIntensity={0.4} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GlitchShader;
