"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Spherize } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/dunes.webp";

type Look = Omit<ComponentProps<typeof Spherize>, "ref" | "children">;

export interface SpherizeShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Wraps the picture around a ball and puts a lamp beside it. */
export function SpherizeShader({ ref, className, children, paused, src = photo, alt, ...look }: SpherizeShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#120a08]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Spherize
            radius={0.8}
            depth={1.4}
            lightPosition={{ x: 0.3, y: 0.24 }}
            lightIntensity={0.5}
            lightSoftness={0.8}
            lightColor="#ffe7c4"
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
export default SpherizeShader;
