"use client";

import type { ComponentProps } from "react";
import { AngularBlur, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof AngularBlur>, "ref" | "children">;

export interface AngularBlurShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Spins the picture around a point, sharp in the middle and smeared toward the edges, like a wheel at speed. */
export function AngularBlurShader({ ref, className, children, paused, src = photo, alt, ...look }: AngularBlurShaderProps) {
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
          <AngularBlur intensity={34} focus={0.16} highlights={0.4} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default AngularBlurShader;
