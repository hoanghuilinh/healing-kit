"use client";

import type { ComponentProps } from "react";
import { ImageTexture, LightLeak } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

type Look = Omit<ComponentProps<typeof LightLeak>, "ref" | "children">;

export interface LightLeakShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Warm light that got into the camera and burned one side of the frame. It breathes a little. */
export function LightLeakShader({ ref, className, children, paused, src = photo, alt, ...look }: LightLeakShaderProps) {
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
          <LightLeak position={{ x: 1, y: 0.2 }} spread={0.7} intensity={0.3} streaks={0.45} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LightLeakShader;
