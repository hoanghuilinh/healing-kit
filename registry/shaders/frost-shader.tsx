"use client";

import type { ComponentProps } from "react";
import { Frost } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqoAAABXRUJQVlA4IJ4AAADQBACdASoYABIAPrVMn0qnJCKhqA1Q4BaJQBWDXAB50SGcbyGTrg0nPPgYPMscwAD+93f7Wq/+k6fKXo1ys9mz3saTtQxpICNdBsPKB9mlES24SxdCONdtMYJGlQogsB1kYRsbu/iROc0Cz/0x7tvyEYmZPjXu5rbDLiZOlKB7E/pxJTTGuTFnwJTlk+FgxLuy2D0qTXaucfzhOAAAAA==";

type Look = Omit<ComponentProps<typeof Frost>, "ref" | "children">;

export interface FrostShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Clear ice, deep blue where it is thick, with frost creeping in from the edges. */
export function FrostShader({ ref, className, children, paused, ...look }: FrostShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0a1622]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Frost
          iceColor="#5cc4f2"
          density={3}
          absorption={0.8}
          frostAmount={0.7}
          sparkle={0.8}
          shape={{
            type: "octahedron3D",
            radius: 0.42,
            rotX: 14,
            rotY: { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.1, easing: "linear" },
          }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FrostShader;
