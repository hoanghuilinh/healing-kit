"use client";

import type { ComponentProps } from "react";
import { ChromaticAberration, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/night.webp";

type Look = Omit<ComponentProps<typeof ChromaticAberration>, "ref" | "children">;

export interface ChromaticAberrationShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Pulls red and blue apart, the way a cheap lens or 3D glasses do. */
export function ChromaticAberrationShader({ ref, className, children, paused, src = photo, alt, ...look }: ChromaticAberrationShaderProps) {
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
          <ChromaticAberration strength={0.2} angle={18} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ChromaticAberrationShader;
