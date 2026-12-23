"use client";

import type { ComponentProps } from "react";
import { Arc, SolidColor, TimeTrail } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAACwAwCdASoYABIAPqVEmkmmJCKhN/qoAMAUiWMAxkAh37q3AWksgAD++b0SckBPg8XP8DoEvyMOn+taxDXN8AzH3zWrHNC/VVGa7KwDYYsrGOumPM+0HuavZQwcwWAA";

type Look = Omit<ComponentProps<typeof TimeTrail>, "ref" | "children">;

export interface TimeTrailShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Whatever moves leaves a glow behind that fades slowly, like headlights in a long exposure. */
export function TimeTrailShader({ ref, className, children, paused, ...look }: TimeTrailShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0b0a12]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#0b0a12" />
          <Arc
            color="#ffb35c"
            radius={0.34}
            aperture={14}
            rotation={{ type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 1, easing: "linear" }}
          />
          <Arc
            color="#ff5e4d"
            radius={0.22}
            aperture={18}
            rotation={{ type: "auto-animate", mode: "loop", outputMin: 360, outputMax: 0, speed: 1.4, easing: "linear" }}
          />
          <TimeTrail trailLength={1.6} diffusion={0.6} zoom={1.006} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default TimeTrailShader;
