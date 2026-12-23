"use client";

import type { ComponentProps } from "react";
import { Fog, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/ridges.webp";

type Look = Omit<ComponentProps<typeof Fog>, "ref" | "children">;

export interface FogShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Fog that fills the frame and parts for the pointer. It closes again behind you. */
export function FogShader({ ref, className, children, paused, src = photo, alt, ...look }: FogShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      warmup={1500}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Fog
            colorA="#e8eef0"
            colorB="#5b7486"
            opacity={0.62}
            speed={0.8}
            turbulence={1.4}
            mouseInfluence={0.5}
            mouseRadius={0.16}
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FogShader;
