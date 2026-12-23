"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Sparkle } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/tide.webp";

type Look = Omit<ComponentProps<typeof Sparkle>, "ref" | "children">;

export interface SparkleShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Star shaped glints that come and go on the brightest parts of the picture. */
export function SparkleShader({ ref, className, children, paused, src = photo, alt, ...look }: SparkleShaderProps) {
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
          <Sparkle size={90} intensity={12} threshold={0.42} rayLength={7} colorize={0.5} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SparkleShader;
