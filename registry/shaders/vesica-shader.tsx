"use client";

import type { ComponentProps } from "react";
import { FilmGrain, SolidColor, Vesica } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpAAAABXRUJQVlA4IIQAAACQBACdASoYABIAPqFGmUmmJCKhN/qoAMAUCUAVHoQvPnrGwvj4HySKHipo64AA/vfpm1rFBzY6uJ/yQMwYYoO8/tQtTaBfuRRuouebZlOG/7MEx6OBiQuZ1hZdiFD0CZ8gYyXk9al4sKtiVIJufBZB0keWJEZSvLDltx/0kgMm3MCgAAA=";

type Look = Omit<ComponentProps<typeof Vesica>, "ref" | "children">;

export interface VesicaShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Where two circles overlap. Upright it is a leaf, on its side an eye. */
export function VesicaShader({ ref, className, children, paused, ...look }: VesicaShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#eef0d8" />
          <Vesica color="#4a7c43" radius={0.62} spread={0.5} rotation={38} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default VesicaShader;
