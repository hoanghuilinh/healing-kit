"use client";

import type { ComponentProps } from "react";
import { Ascii, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/lamp.webp";

type Look = Omit<ComponentProps<typeof Ascii>, "ref" | "children">;

export interface AsciiShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Draws the picture out of letters, dense ones for the bright parts and dots for the dark. */
export function AsciiShader({ ref, className, children, paused, src = photo, alt, ...look }: AsciiShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0d0c0b]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Ascii cellSize={22} gamma={0.35} spacing={0.95} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default AsciiShader;
