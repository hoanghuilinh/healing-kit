"use client";

import type { ComponentProps } from "react";
import { ImageTexture, TiltShift } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

type Look = Omit<ComponentProps<typeof TiltShift>, "ref" | "children">;

export interface TiltShiftShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Keeps one band in focus and lets the rest go, until a real room looks like a dollhouse. */
export function TiltShiftShader({ ref, className, children, paused, src = photo, alt, ...look }: TiltShiftShaderProps) {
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
          <TiltShift intensity={62} width={0.2} falloff={0.4} center={{ x: 0.5, y: 0.6 }} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default TiltShiftShader;
