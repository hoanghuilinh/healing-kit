"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Tritone } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/ridges.webp";

type Look = Omit<ComponentProps<typeof Tritone>, "ref" | "children">;

export interface TritoneShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** One color for the shadows, one for the middle, one for the light. */
export function TritoneShader({ ref, className, children, paused, src = photo, alt, ...look }: TritoneShaderProps) {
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
          <Tritone colorA="#1d1238" colorB="#d8434e" colorC="#ffe2b0" blendMid={0.5} colorSpace="oklab" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default TritoneShader;
