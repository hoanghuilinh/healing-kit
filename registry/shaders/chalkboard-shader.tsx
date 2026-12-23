"use client";

import type { ComponentProps } from "react";
import { Chalkboard, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/cup.webp";

type Look = Omit<ComponentProps<typeof Chalkboard>, "ref" | "children">;

export interface ChalkboardShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Redraws the picture in chalk on a school blackboard, edges first and then some hatching. */
export function ChalkboardShader({ ref, className, children, paused, src = photo, alt, ...look }: ChalkboardShaderProps) {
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
          <Chalkboard
            boardColor="#20352e"
            chalkColor="#f3efe0"
            edgeSensitivity={0.62}
            edgeThickness={2}
            shading={0.3}
            hatchScale={11}
            grain={0.5}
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
export default ChalkboardShader;
