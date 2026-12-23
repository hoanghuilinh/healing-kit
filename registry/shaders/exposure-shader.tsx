"use client";

import type { ComponentProps } from "react";
import { Exposure, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/night.webp";

type Look = Omit<ComponentProps<typeof Exposure>, "ref" | "children">;

export interface ExposureShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Lets in more light, or less. Blacks stay black while the highlights open up. */
export function ExposureShader({ ref, className, children, paused, src = photo, alt, ...look }: ExposureShaderProps) {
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
          <Exposure exposure={2.2} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ExposureShader;
