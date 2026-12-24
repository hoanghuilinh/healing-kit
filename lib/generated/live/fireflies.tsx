"use client";

import { CustomShader, type CustomShaderProps, ImageTexture } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/meadow.webp";

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function Fireflies(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface FirefliesShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Sixty four fireflies over a meadow at night. They drift about on their own and come to see what the pointer is. */
export function FirefliesShader({ ref, className, children, paused, src = photo, alt, ...look }: FirefliesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      warmup={2500}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Fireflies size={0.7} blendMode="linearDodge" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FirefliesShader;
