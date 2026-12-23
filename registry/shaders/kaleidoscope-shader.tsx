"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Kaleidoscope } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof Kaleidoscope>, "ref" | "children">;

export interface KaleidoscopeShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Mirrors one wedge of the picture around a point and turns it slowly, with no two moments alike. */
export function KaleidoscopeShader({ ref, className, children, paused, src = photo, alt, ...look }: KaleidoscopeShaderProps) {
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
          <Kaleidoscope
            segments={10}
            center={{ x: 0.42, y: 0.4 }}
            angle={{ type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.08, easing: "linear" }}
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
export default KaleidoscopeShader;
