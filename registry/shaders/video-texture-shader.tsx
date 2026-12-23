"use client";

import type { ComponentProps } from "react";
import { Halftone, VideoTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const film = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/one-day-out.webm";
const still = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/one-day-out.webp";

type Look = Omit<ComponentProps<typeof VideoTexture>, "ref" | "children" | "url">;

export interface VideoTextureShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused" | "poster" | "alt"> {
  /** The video. It plays without sound. */
  src?: string;
}

/** A video as a layer, and any effect you like on top of it. Here it runs through a newspaper press. */
export function VideoTextureShader({ ref, className, children, paused, src = film, poster = still, alt, ...look }: VideoTextureShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      alt={alt}
      layers={
        <>
          <VideoTexture url={src} objectFit="cover" {...look} />
          <Halftone style="cmyk" frequency={110} paperColor="#fbf3e2" />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default VideoTextureShader;
