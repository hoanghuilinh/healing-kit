"use client";

import type { ComponentProps } from "react";
import { FilmGrain, SolidColor, Star } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "";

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
