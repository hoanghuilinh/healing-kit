"use client";

import type { ComponentProps } from "react";
import { FilmGrain, SolidColor, Star } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRq4AAABXRUJQVlA4IKIAAACQBQCdASoYABIAPrVMn0snJCKhqA1Q4BaJbAC7MoR07uAdI8AykP56i6FLU8CC2wvEU36oAAD+7owXdSkqTPigw/7WC7NL66ptZDfJ6LuIx/WENstg6uef0WeEWa9XuwIrgKQ2/qJVBZjqficUKp4Bvpk9MQ1+rvtRTGp5/fUd1DGP3F+EmGwDMuvj25Yr/Fy6mElLI3KoqhvUEIIhSmRHwAA=";

type Look = Omit<ComponentProps<typeof Star>, "ref" | "children">;

export interface StarShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Three points to twelve, fat or thin. Ten fat ones make a price tag. */
export function StarShader({ ref, className, children, paused, ...look }: StarShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#23395b" />
          <Star color="#ffc857" radius={0.44} sides={5} innerRatio={0.48} rotation={12} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default StarShader;
