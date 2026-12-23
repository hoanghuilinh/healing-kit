"use client";

import type { ComponentProps } from "react";
import { IsometricCubes } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRuwAAABXRUJQVlA4IOAAAADwBQCdASoYABIAPrVUpE0nJKOiKAgA4BaJQBOmY2XZoqtsAA+YKcAdw3zTZ35gWwZT1SZRGpSngAD+sCNfYbLF9thDNbQ/o904AWGPckMbKJnE21Jng1g2gbudeFlmjYXM8j3xCrfMv61EVzU9NYeAKWiMoKnFPPYUSKEI1HNxTETiOjpCBJi0M4ka1m55wSY3aGMMsmlKB7XQjIjSHYJxPizJOkSR/KDNnOP1tbptyCBlh6nsGwNOwBErK4Qnbnh1UYsbVGLRcy8/OL+FJL3gflSSIi1G8HEtwkjUUAAAAA==";

type Look = Omit<ComponentProps<typeof IsometricCubes>, "ref" | "children">;

export interface IsometricCubesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Stacked cubes, or a floor with holes in it. Your eyes decide, then change their mind. */
export function IsometricCubesShader({ ref, className, children, paused, ...look }: IsometricCubesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <IsometricCubes
          colorA="#f2a65a"
          colorB="#2c7a7b"
          lineColor="#fdf3e1"
          cells={6}
          thickness={2}
          colorVariation={0.7}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default IsometricCubesShader;
