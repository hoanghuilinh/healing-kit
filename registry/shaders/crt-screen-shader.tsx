"use client";

import type { ComponentProps } from "react";
import { CRTScreen, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/arches.webp";

type Look = Omit<ComponentProps<typeof CRTScreen>, "ref" | "children">;

export interface CRTScreenShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Glowing red, green and blue dots, scanlines and dark corners. Your picture, on channel three. */
export function CRTScreenShader({ ref, className, children, paused, src = photo, alt, ...look }: CRTScreenShaderProps) {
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
          <CRTScreen
            pixelSize={96}
            scanlineIntensity={0.4}
            scanlineFrequency={260}
            brightness={1.4}
            colorShift={1.6}
            vignetteIntensity={0.8}
            vignetteRadius={0.62}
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
export default CRTScreenShader;
