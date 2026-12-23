"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Pixelate } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof Pixelate>, "ref" | "children">;

export interface PixelateShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Big square pixels. Round them off and leave a gap, and you get a peg board. */
export function PixelateShader({ ref, className, children, paused, src = photo, alt, ...look }: PixelateShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#1b1512]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Pixelate scale={44} gap={0.12} roundness={1} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PixelateShader;
