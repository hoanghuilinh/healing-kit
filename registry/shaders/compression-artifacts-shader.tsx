"use client";

import type { ComponentProps } from "react";
import { CompressionArtifacts, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/cup.webp";

type Look = Omit<ComponentProps<typeof CompressionArtifacts>, "ref" | "children">;

export interface CompressionArtifactsShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The look of a picture that has been saved, sent and saved again forty times. */
export function CompressionArtifactsShader({ ref, className, children, paused, src = photo, alt, ...look }: CompressionArtifactsShaderProps) {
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
          <CompressionArtifacts quality={4} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CompressionArtifactsShader;
