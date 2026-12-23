"use client";

import type { ComponentProps } from "react";
import { ImageTexture, Twirl } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/blocks.webp";

type Look = Omit<ComponentProps<typeof Twirl>, "ref" | "children">;

export interface TwirlShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Winds the picture around a point, and slowly lets it unwind again. */
export function TwirlShader({ ref, className, children, paused, src = photo, alt, ...look }: TwirlShaderProps) {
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
          <Twirl
            intensity={{ type: "auto-animate", mode: "ping-pong", outputMin: -2.4, outputMax: 2.4, speed: 0.3 }}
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
export default TwirlShader;
