"use client";

import type { ComponentProps } from "react";
import { Duotone, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/stones.webp";

type Look = Omit<ComponentProps<typeof Duotone>, "ref" | "children">;

export interface DuotoneShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Prints the picture in two inks, one for the shadows and one for the light. */
export function DuotoneShader({ ref, className, children, paused, src = photo, alt, ...look }: DuotoneShaderProps) {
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
          <Duotone colorA="#1f2a5c" colorB="#ffc9a3" blend={0.5} colorSpace="oklab" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DuotoneShader;
