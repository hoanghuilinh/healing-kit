"use client";

import type { ComponentProps } from "react";
import { FilmGrain, SolidColor, Trapezoid } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAADwAwCdASoYABIAPpE6mEeloyKhMAgAsBIJYgC06CHfaEowgcnCuZm6AP72Avw0yeryX6iNv9Rwq30uswJXhfL0fXrTy8OQKVuRWylkMP7Xeppmrpw/Ao4bWHv/F5MWOohAqw+GCl4CkM6kOWc6dT0AAAA=";

type Look = Omit<ComponentProps<typeof Trapezoid>, "ref" | "children">;

export interface TrapezoidShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Wide at one end, narrow at the other: a lampshade, a bucket, a road going away. */
export function TrapezoidShader({ ref, className, children, paused, ...look }: TrapezoidShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#efd9b4" />
          <Trapezoid color="#b5452c" bottomWidth={0.42} topWidth={0.22} height={0.27} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default TrapezoidShader;
