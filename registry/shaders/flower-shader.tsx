"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Flower, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqoAAABXRUJQVlA4IJ4AAACwBACdASoYABIAPpE4mEiloyIhMBgIALASCWgAuy85e6BVge6ggx1OS0qTK7KAAPxOZsULivsosUtuAo65wtm51t0qUWCXF6aPG9019iL5HIPIjoX7+LS/W+st+4sekTAr8SzI4Nn/+B6aUGuIxZZK6bfvDCy2YMgO63i1aZvdB+AKTHfilJIR7eDyokk0xDhvsifvdusNbRz5o4AAAA==";

type Look = Omit<ComponentProps<typeof Flower>, "ref" | "children">;

export interface FlowerShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Petals around a middle. Three for a clover, twelve for a daisy. */
export function FlowerShader({ ref, className, children, paused, ...look }: FlowerShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#e76f51" />
          <Flower color="#fff0d2" radius={0.42} sides={8} innerRatio={0.52} rotation={11} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FlowerShader;
