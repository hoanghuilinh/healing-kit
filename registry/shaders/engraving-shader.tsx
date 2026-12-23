"use client";

import type { ComponentProps } from "react";
import { Engraving, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/stones.webp";

type Look = Omit<ComponentProps<typeof Engraving>, "ref" | "children">;

export interface EngravingShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Redraws the picture as engraved lines that swell in the shadows, like the portrait on a banknote. */
export function EngravingShader({ ref, className, children, paused, src = photo, alt, ...look }: EngravingShaderProps) {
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
          <Engraving
            style="crosshatch"
            frequency={120}
            angle={12}
            relief={0.8}
            contrast={1.3}
            inkColor="#1d2b3a"
            paperColor="#f3ead8"
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default EngravingShader;
