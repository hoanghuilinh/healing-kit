"use client";

import type { ComponentProps } from "react";
import { Frost } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRr4AAABXRUJQVlA4ILIAAACwBQCdASoYABIAPpE6mUgloyKhKA1QsBIJQBYj5MAs3AB5pqEDqAA6fm9a1epSOYEI7JCNBAAA/vpfrVLQ0CpXRaCOWq8uVmxyNQBDrHoET5tnc8ZvtPJqC+vBvYYpUIFgC1Y7TkL9Q4Rrr0pcfUxwLe3oEa16+p3Kh/qUexwFDUCMSj2SkR8fJdz3eD+W50MJ90C36hmmbvuXaGEz2IuhgFJLsZeMSpNeK0jxKiwWgwAA";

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
