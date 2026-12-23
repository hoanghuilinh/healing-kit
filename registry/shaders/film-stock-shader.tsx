"use client";

import type { ComponentProps } from "react";
import { FilmStock, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

type Look = Omit<ComponentProps<typeof FilmStock>, "ref" | "children">;

export interface FilmStockShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Ten kinds of film, measured from the real thing, with the red glow that light leaves around bright edges. */
export function FilmStockShader({ ref, className, children, paused, src = photo, alt, ...look }: FilmStockShaderProps) {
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
          <FilmStock stock="warm200" strength={1} halation={0.7} halationRadius={36} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FilmStockShader;
