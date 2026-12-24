"use client";

import { CustomShader, type CustomShaderProps, ImageTexture } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/arches.webp";

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function BreakAndMend(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface BreakAndMendShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The picture breaks into shards, they drift apart, and then it all goes back together. Never the same cracks twice. */
export function BreakAndMendShader({ ref, className, children, paused, src = photo, alt, ...look }: BreakAndMendShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#14110f]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <BreakAndMend {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BreakAndMendShader;
