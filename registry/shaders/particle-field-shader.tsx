"use client";

import type { ComponentProps } from "react";
import { ImageTexture, ParticleField } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/petals.webp";

type Look = Omit<ComponentProps<typeof ParticleField>, "ref" | "children">;

export interface ParticleFieldShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Breaks the picture into thousands of points with depth. Push through them with the pointer and they find their way back. */
export function ParticleFieldShader({ ref, className, children, paused, src = photo, alt, ...look }: ParticleFieldShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0c0a0a]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <ParticleField
            count={26000}
            particleSize={0.9}
            depth={0.9}
            rotationX={-16}
            rotationY={{ type: "auto-animate", mode: "ping-pong", outputMin: -26, outputMax: 26, speed: 0.24 }}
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
export default ParticleFieldShader;
