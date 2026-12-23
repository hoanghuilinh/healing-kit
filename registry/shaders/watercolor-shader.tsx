"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Watercolor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/cup.webp";

type Look = Omit<ComponentProps<typeof Watercolor>, "ref" | "children">;

export interface WatercolorShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Lets the colors pool and dry with a darker edge, on paper you can almost feel. */
export function WatercolorShader({ ref, className, children, paused, src = photo, alt, ...look }: WatercolorShaderProps) {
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
          <Watercolor radius={6} bleed={0.6} paper={0.25} strength={0.8} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WatercolorShader;
