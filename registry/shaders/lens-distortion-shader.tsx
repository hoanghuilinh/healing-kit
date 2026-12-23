"use client";

import type { ComponentProps } from "react";
import { ImageTexture, LensDistortion } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof LensDistortion>, "ref" | "children">;

export interface LensDistortionShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Splits the picture into dozens of colored copies and fans them out, like looking through the edge of a prism. */
export function LensDistortionShader({ ref, className, children, paused, src = photo, alt, ...look }: LensDistortionShaderProps) {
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
          <LensDistortion spread={0.6} count={40} swirl={0.4} focusCenter={0.9} perspective={0} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LensDistortionShader;
