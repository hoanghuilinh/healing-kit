"use client";

import type { ComponentProps } from "react";
import { Glass, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/dunes.webp";

type Look = Omit<ComponentProps<typeof Glass>, "ref" | "children">;

export interface GlassShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** A piece of clear glass, lying on your picture and bending it the way glass does. */
export function GlassShader({ ref, className, children, paused, src = photo, alt, ...look }: GlassShaderProps) {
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
          <Glass
            refraction={1.1}
            thickness={0.5}
            aberration={0.5}
            highlight={0.3}
            fresnel={0.15}
            shape={{ type: "sphere3D", radius: 0.34 }}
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
export default GlassShader;
