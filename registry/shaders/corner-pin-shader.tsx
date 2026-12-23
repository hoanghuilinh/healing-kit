"use client";

import type { ComponentProps } from "react";
import { CornerPin, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/dunes.webp";

type Look = Omit<ComponentProps<typeof CornerPin>, "ref" | "children">;

export interface CornerPinShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Pins each corner of the picture wherever you like: on a billboard, a phone at an angle, the side of a box. */
export function CornerPinShader({ ref, className, children, paused, src = photo, alt, ...look }: CornerPinShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#e9dfce]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          {/* A hair larger than the frame, or stretched edges come out empty at some sizes. */}
          <ImageTexture url={src} objectFit="cover" transform={{ scale: 1.002 }} />
          <CornerPin
            topLeft={{ x: 0.2, y: 0.24 }}
            topRight={{ x: 0.8, y: 0.1 }}
            bottomLeft={{ x: 0.2, y: 0.72 }}
            bottomRight={{ x: 0.8, y: 0.9 }}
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
export default CornerPinShader;
