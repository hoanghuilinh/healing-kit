"use client";

import type { ComponentProps } from "react";
import { Satin } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpoAAABXRUJQVlA4II4AAABwBACdASoYABIAPrVQn0ynJKKiKAqo4BaJYwDM0AtGfQ5w3Vl35uM6ZZryAAD+webM95zVijZKN2ZksGLd43tMSQMU1o60MHZ1YmZ6b7EjJntYUI+C+S/4399XlUgtjS7gPU7QiLBOB5jeZKiiGntAo8Z7m5eGAL2qzfmwzGWix/Y9PMH+vY8yFAJqEGAA";

type Look = Omit<ComponentProps<typeof Satin>, "ref" | "children">;

export interface SatinShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A hanging cloth that breathes in a light wind, with the shine running along the folds. */
export function SatinShader({ ref, className, children, paused, ...look }: SatinShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Satin color="#0d5c4a" highlightColor="#8fe0c1" foldCount={7} foldDepth={0.55} breeze={0.5} speed={0.8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SatinShader;
