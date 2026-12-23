"use client";

import type { ComponentProps } from "react";
import { FlowField, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/silk.webp";

type Look = Omit<ComponentProps<typeof FlowField>, "ref" | "children">;

export interface FlowFieldShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The picture turns to liquid and drifts, without ever spilling out of its frame. */
export function FlowFieldShader({ ref, className, children, paused, src = photo, alt, ...look }: FlowFieldShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          {/* A hair larger than the frame, or stretched edges come out empty at some sizes. */}
          <ImageTexture url={src} objectFit="cover" transform={{ scale: 1.002 }} />
          <FlowField strength={0.24} detail={1.6} speed={1.6} evolutionSpeed={2} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FlowFieldShader;
