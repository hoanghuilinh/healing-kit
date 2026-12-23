"use client";

import type { ComponentProps } from "react";
import { Bulge, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/blocks.webp";

type Look = Omit<ComponentProps<typeof Bulge>, "ref" | "children">;

export interface BulgeShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** A round swelling that follows the pointer, as if something were pushing from behind the picture. */
export function BulgeShader({ ref, className, children, paused, src = photo, alt, ...look }: BulgeShaderProps) {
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
          <Bulge center={{ type: "mouse-position", smoothing: 0.2 }} strength={0.8} radius={0.8} falloff={0.4} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BulgeShader;
