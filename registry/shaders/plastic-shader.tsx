"use client";

import type { ComponentProps } from "react";
import { Plastic } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnYAAABXRUJQVlA4IGoAAABwBACdASoYABIAPpE6mUiloyIhMBgIALASCWQAtRs0OZ+zADBZnnb4rF2MAAD+7Uds39mU6QrzenjdWD2WsxS4WgADbb/8wSQH+TOV+R7Gka/tQdvSqomvWZl+f0JCQ+IwljoJOvlswAAA";

type Look = Omit<ComponentProps<typeof Plastic>, "ref" | "children">;

export interface PlasticShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Molded plastic with soft studio light on it. Toys, buttons, things you want to press. */
export function PlasticShader({ ref, className, children, paused, ...look }: PlasticShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f2c14e]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Plastic
          colorA="#ff6b57"
          colorB="#c92a3a"
          roughness={0.1}
          crumple={0}
          shading={0.5}
          shape={{
            type: "link3D",
            radius: 0.17,
            length: 0.13,
            tube: 0.085,
            rotX: 24,
            rotY: { type: "auto-animate", mode: "ping-pong", outputMin: -50, outputMax: 50, speed: 0.24 },
            rotZ: 32,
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
export default PlasticShader;
