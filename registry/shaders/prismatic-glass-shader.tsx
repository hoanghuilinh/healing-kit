"use client";

import type { ComponentProps } from "react";
import { ImageTexture, PrismaticGlass } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/tide.webp";

type Look = Omit<ComponentProps<typeof PrismaticGlass>, "ref" | "children">;

export interface PrismaticGlassShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Heavy glass where every color takes its own way through, and some light never gets out. */
export function PrismaticGlassShader({ ref, className, children, paused, src = photo, alt, ...look }: PrismaticGlassShaderProps) {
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
          <PrismaticGlass
            dispersion={1}
            innerFire={2}
            coating={0.5}
            backdrop={1}
            shape={{
              type: "octahedron3D",
              radius: 0.36,
              rotX: 20,
              rotY: { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.08, easing: "linear" },
            }}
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
export default PrismaticGlassShader;
