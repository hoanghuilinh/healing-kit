"use client";

import type { ComponentProps } from "react";
import { ThinFilm } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAABQBACdASoYABIAPpE6mUiloyKhMBgIALASCWcAxNgQ8CX8nruyyWMbtBUAAP75wjmTPZP5wSGdtZ4Q8gUY+ej+XoBXapul849j5G+9c+X27FafzoZFZ5u3YWuzg1YJzFyeT3cgAAA=";

type Look = Omit<ComponentProps<typeof ThinFilm>, "ref" | "children">;

export interface ThinFilmShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Only the edge catches the light, in the colors of oil on water. */
export function ThinFilmShader({ ref, className, children, paused, ...look }: ThinFilmShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0e1a22]", className)}
      paused={paused}
      poster={poster}
      layers={
        <ThinFilm
          intensity={1.6}
          rimWidth={1.3}
          dispersion={0.7}
          shape={{ type: "blob3D", radius: 0.33, wobble: 0.05, wobbliness: 4, speed: 0.7 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ThinFilmShader;
