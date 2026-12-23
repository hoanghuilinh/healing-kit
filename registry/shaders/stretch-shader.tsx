"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Stretch } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/stones.webp";

type Look = Omit<ComponentProps<typeof Stretch>, "ref" | "children">;

export interface StretchShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Takes the last row of pixels and pulls it like taffy, all the way to the edge. */
export function StretchShader({ ref, className, children, paused, src = photo, alt, ...look }: StretchShaderProps) {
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
          <Stretch center={{ x: 0.5, y: 0.52 }} angle={90} strength={1} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default StretchShader;
