"use client";

import type { ComponentProps } from "react";
import { ImageTexture, ObjectTracker } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/stones.webp";

type Look = Omit<ComponentProps<typeof ObjectTracker>, "ref" | "children">;

export interface ObjectTrackerShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Boxes around whatever stands out, with a number on each. It looks clever and knows nothing. */
export function ObjectTrackerShader({ ref, className, children, paused, src = photo, alt, ...look }: ObjectTrackerShaderProps) {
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
          <ObjectTracker
            detectionMode="dark"
            threshold={0.5}
            layout="grid"
            cellSize={300}
            labelMode="percentage"
            strokeColor="#ffffff"
            fillColor="#ffffff14"
            labelBackgroundColor="#ffffff"
            labelColor="#1b1b1b"
            fontSize={0.028}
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
export default ObjectTrackerShader;
