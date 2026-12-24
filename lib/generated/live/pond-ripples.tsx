"use client";

import { CustomShader, type CustomShaderProps, ImageTexture } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/cup.webp";

/** The props of the shader above. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function PondRipples(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface PondRipplesShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The picture lies under shallow water. Draw a finger through it and the ripples run to the edge and back. */
export function PondRipplesShader({ ref, className, children, paused, src = photo, alt, ...look }: PondRipplesShaderProps) {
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
          <PondRipples intensity={0.06} shine={0.5} radius={0.6} decay={3} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PondRipplesShader;
