"use client";

import type { ComponentProps } from "react";
import { ImageTexture, LensFlare } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/ridges.webp";

type Look = Omit<ComponentProps<typeof LensFlare>, "ref" | "children">;

export interface LensFlareShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** What a real lens does when the sun gets in: a star, a halo and a row of ghosts. */
export function LensFlareShader({ ref, className, children, paused, src = photo, alt, ...look }: LensFlareShaderProps) {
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
          <LensFlare
            lightPosition={{ x: 0.27, y: 0.24 }}
            intensity={0.9}
            ghostIntensity={0.8}
            haloIntensity={0.4}
            starburstPoints={8}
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
export default LensFlareShader;
