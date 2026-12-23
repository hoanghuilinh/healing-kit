"use client";

import type { ComponentProps } from "react";
import { ImageTexture, ZoomBlur } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/night.webp";

type Look = Omit<ComponentProps<typeof ZoomBlur>, "ref" | "children">;

export interface ZoomBlurShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Everything rushes away from one point, the way it looks when you twist the lens during the shot. */
export function ZoomBlurShader({ ref, className, children, paused, src = photo, alt, ...look }: ZoomBlurShaderProps) {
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
          <ZoomBlur intensity={46} center={{ x: 0.5, y: 0.5 }} focus={0.12} highlights={0.6} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ZoomBlurShader;
