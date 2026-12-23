"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Mirror } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/ridges.webp";

type Look = Omit<ComponentProps<typeof Mirror>, "ref" | "children">;

export interface MirrorShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Folds the picture along a line. Lay the line flat and the mountains stand over a lake. */
export function MirrorShader({ ref, className, children, paused, src = photo, alt, ...look }: MirrorShaderProps) {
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
          <Mirror angle={90} center={{ x: 0.5, y: 0.6 }} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default MirrorShader;
