"use client";

import type { ComponentProps } from "react";
import { Flip, Group, ImageTexture, LinearGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/ridges.webp";

type Look = Omit<ComponentProps<typeof Flip>, "ref" | "children">;

export interface FlipShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Turns a layer upside down or left to right. Turn only the lower half and there is a lake. */
export function FlipShader({ ref, className, children, paused, src = photo, alt, ...look }: FlipShaderProps) {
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
          <LinearGradient
            id="lake"
            visible={false}
            colorA="#ffffff00"
            colorB="#ffffff"
            start={{ x: 0.5, y: 0.499 }}
            end={{ x: 0.5, y: 0.501 }}
          />
          <Group maskSource="lake">
            <ImageTexture url={src} objectFit="cover" />
            <Flip flipY {...look} />
          </Group>
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FlipShader;
