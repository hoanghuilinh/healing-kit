"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Saturation } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/shakshuka.webp";

type Look = Omit<ComponentProps<typeof Saturation>, "ref" | "children">;

export interface SaturationShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** From almost gray to far too much. */
export function SaturationShader({ ref, className, children, paused, src = photo, alt, ...look }: SaturationShaderProps) {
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
          <Saturation intensity={1.5} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SaturationShader;
