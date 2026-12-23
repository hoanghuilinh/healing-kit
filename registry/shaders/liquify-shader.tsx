"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Liquify } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/blocks.webp";

type Look = Omit<ComponentProps<typeof Liquify>, "ref" | "children">;

export interface LiquifyShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The picture behaves like pudding. Push it and it wobbles back into place. */
export function LiquifyShader({ ref, className, children, paused, src = photo, alt, ...look }: LiquifyShaderProps) {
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
          <Liquify intensity={15} stiffness={3} damping={2.4} radius={1} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LiquifyShader;
