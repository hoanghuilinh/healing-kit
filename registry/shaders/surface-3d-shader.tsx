"use client";

import type { ComponentProps } from "react";
import { Stripes, Surface3D } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "";

type Look = Omit<ComponentProps<typeof Surface3D>, "ref" | "children">;

export interface Surface3DShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Lays whatever is below it over a moving surface, with light on the slopes. Stripes make a flag. */
export function Surface3DShader({ ref, className, children, paused, ...look }: Surface3DShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0f2a3a]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <Stripes colorA="#f7ead2" colorB="#d8472f" angle={90} density={9} speed={0} />
          <Surface3D
            amplitude={0.34}
            frequency={1.3}
            tilt={42}
            zoom={1.2}
            speed={0.8}
            lighting={62}
            glossiness={24}
            highlights={26}
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default Surface3DShader;
