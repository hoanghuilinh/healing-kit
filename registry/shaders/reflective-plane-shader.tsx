"use client";

import type { ComponentProps } from "react";
import { ImageTexture, ReflectivePlane } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/night.webp";

type Look = Omit<ComponentProps<typeof ReflectivePlane>, "ref" | "children">;

export interface ReflectivePlaneShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** A polished floor under whatever is above it, blurrier the further down you look. */
export function ReflectivePlaneShader({ ref, className, children, paused, src = photo, alt, ...look }: ReflectivePlaneShaderProps) {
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
          <ReflectivePlane height={0.62} distance={0.7} falloff={0.6} blur={2.4} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ReflectivePlaneShader;
