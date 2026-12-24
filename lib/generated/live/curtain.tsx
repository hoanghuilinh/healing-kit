"use client";

import { CustomShader, type CustomShaderProps, ImageTexture } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/tide.webp";

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function Curtain(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface CurtainShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Your picture printed on a cloth that hangs from its top edge. It sways a little, and it gives way when you brush past. */
export function CurtainShader({ ref, className, children, paused, src = photo, alt, ...look }: CurtainShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#d9c7ae]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Curtain gather={0.3} wind={0.6} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CurtainShader;
