"use client";

import type { ComponentProps } from "react";
import { Holographic } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAAAQBACdASoYABIAPpE6l0eloyIhMAgAsBIJYwC7ACHgDpJ2S4StNtZ51AD++K4Xdz6FxVWZgwBtAsaqyBbbpwDizv1rBNsHVK9rN7m+eBlBd18Ov61srSgAAAA=";

type Look = Omit<ComponentProps<typeof Holographic>, "ref" | "children">;

export interface HolographicShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Foil that throws a different color from every angle, with a little glitter in it. */
export function HolographicShader({ ref, className, children, paused, ...look }: HolographicShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#ece8e1]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Holographic
          foilScale={1.2}
          saturation={0.7}
          crinkle={0.6}
          sparkle={0.6}
          shape={{ type: "starSDF", radius: 0.38, sides: 12, innerRatio: 0.82, rotation: 8 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default HolographicShader;
