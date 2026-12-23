"use client";

import type { ComponentProps } from "react";
import { ImageTexture, PixelSort } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/tide.webp";

type Look = Omit<ComponentProps<typeof PixelSort>, "ref" | "children">;

export interface PixelSortShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Pixels near the pointer line up by brightness and stay that way for a while. */
export function PixelSortShader({ ref, className, children, paused, src = photo, alt, ...look }: PixelSortShaderProps) {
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
          <PixelSort radius={0.34} strength={0.5} decay={0.06} axis="vertical" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PixelSortShader;
