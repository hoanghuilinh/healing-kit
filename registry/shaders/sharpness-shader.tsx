"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Sharpness } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/ridges.webp";

type Look = Omit<ComponentProps<typeof Sharpness>, "ref" | "children">;

export interface SharpnessShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Finds the edges and makes them crisper. */
export function SharpnessShader({ ref, className, children, paused, src = photo, alt, ...look }: SharpnessShaderProps) {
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
          <Sharpness sharpness={3.4} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SharpnessShader;
