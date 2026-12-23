"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Stone } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof Stone>, "ref" | "children">;

export interface StoneShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Presses the picture into rough stone, veins and all. */
export function StoneShader({ ref, className, children, paused, src = photo, alt, ...look }: StoneShaderProps) {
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
          <Stone intensity={0.9} scale={1.2} contrast={0.2} distortion={0.3} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default StoneShader;
