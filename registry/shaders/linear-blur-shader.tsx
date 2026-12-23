"use client";

import type { ComponentProps } from "react";
import { ImageTexture, LinearBlur } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/tide.webp";

type Look = Omit<ComponentProps<typeof LinearBlur>, "ref" | "children">;

export interface LinearBlurShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Drags the picture along one line. A sunset becomes a few long strokes of color. */
export function LinearBlurShader({ ref, className, children, paused, src = photo, alt, ...look }: LinearBlurShaderProps) {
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
          <LinearBlur intensity={92} angle={0} highlights={0.3} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LinearBlurShader;
