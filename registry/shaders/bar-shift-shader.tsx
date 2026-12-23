"use client";

import type { ComponentProps } from "react";
import { BarShift, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/vase.webp";

type Look = Omit<ComponentProps<typeof BarShift>, "ref" | "children">;

export interface BarShiftShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Cuts the picture into bars and slides each one its own way, like a poster torn and glued back badly. */
export function BarShiftShader({ ref, className, children, paused, src = photo, alt, ...look }: BarShiftShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          {/* A hair larger than the frame, or stretched edges come out empty at some sizes. */}
          <ImageTexture url={src} objectFit="cover" transform={{ scale: 1.002 }} />
          <BarShift count={11} angle={0} intensity={0.16} seed={4} speed={0.3} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BarShiftShader;
