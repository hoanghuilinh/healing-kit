"use client";

import type { ComponentProps } from "react";
import { Bend, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/ridges.webp";

type Look = Omit<ComponentProps<typeof Bend>, "ref" | "children">;

export interface BendShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Bends the picture like a wide curved screen, with the ends coming toward you. */
export function BendShader({ ref, className, children, paused, src = photo, alt, ...look }: BendShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0d1420]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          {/* A hair larger than the frame, or stretched edges come out empty at some sizes. */}
          <ImageTexture url={src} objectFit="cover" transform={{ scale: 1.002 }} />
          <Bend strength={0.62} falloff={0.2} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BendShader;
