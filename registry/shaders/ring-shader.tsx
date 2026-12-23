"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Ring, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRq4AAABXRUJQVlA4IKIAAAAQBQCdASoYABIAPrVQoEynJKMiKAqo4BaJaAC06BE/sj8ts2MKZU/UZAShIZZTaVYAAP7x3DMGvM0C/57SLm3DUJT36XUwn/rXNYBQxvCUUfv/BHva/aYEgyZqau7x2o0tDzqqRsE+fQts0TTja38kyS+Jk8QJ9ya6MZd71hN2+N6Xs+TwHh2wisWvDHaZfJprTKADKgHi4eQZL6KjkwVpZAA=";

type Look = Omit<ComponentProps<typeof Ring>, "ref" | "children">;

export interface RingShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A ring with a band as thin as a wire or as thick as a tire. */
export function RingShader({ ref, className, children, paused, ...look }: RingShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#cfe3dc" />
          <Ring color="#1d6a72" radius={0.31} thickness={0.1} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RingShader;
