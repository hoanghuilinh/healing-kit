"use client";

import type { ComponentProps } from "react";
import { Halftone, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof Halftone>, "ref" | "children">;

export interface HalftoneShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Four inks in tilted rows of dots, as in a Sunday newspaper. Or one ink, if money is tight. */
export function HalftoneShader({ ref, className, children, paused, src = photo, alt, ...look }: HalftoneShaderProps) {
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
          <Halftone
            style="cmyk"
            frequency={88}
            misprint={0.0025}
            misprintAngle={40}
            paperColor="#fbf3e2"
            cyanColor="#1d9bd1"
            magentaColor="#e84a7f"
            yellowColor="#ffd83d"
            blackColor="#1f1b18"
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
export default HalftoneShader;
