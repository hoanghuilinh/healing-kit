"use client";

import type { ComponentProps } from "react";
import { Dither, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/vase.webp";

type Look = Omit<ComponentProps<typeof Dither>, "ref" | "children">;

export interface DitherShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Two colors and a lot of dots, the way old computers showed photographs. */
export function DitherShader({ ref, className, children, paused, src = photo, alt, ...look }: DitherShaderProps) {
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
          <Dither pattern="bayer4" pixelSize={3} threshold={0.52} colorA="#26324f" colorB="#ffe1b8" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DitherShader;
