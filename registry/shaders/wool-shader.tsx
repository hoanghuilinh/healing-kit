"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Wool } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/blocks.webp";

type Look = Omit<ComponentProps<typeof Wool>, "ref" | "children">;

export interface WoolShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Your picture, as if someone had knitted it over a long winter. */
export function WoolShader({ ref, className, children, paused, src = photo, alt, ...look }: WoolShaderProps) {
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
          <Wool intensity={0.9} scale={3} contrast={-0.1} distortion={0.3} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WoolShader;
