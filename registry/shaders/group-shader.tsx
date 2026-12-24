"use client";

import type { ComponentProps } from "react";
import { Circle, FilmGrain, Group, RoundedRect, SolidColor, Star } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRo4AAABXRUJQVlA4IIIAAAAwBACdASoYABIAPrVOpEunJCOhqAqo4BaJQBYfRAACnBBmzyKoeMSnwAAA/vNwIj+w7iG9MEe1GRZ01yrJFkdNZnSQgVHp+jEWmQIc/EvDoKxwuy4udtOEst1VE/ioGxS4b2488YyEwowCrGJjSA8YCM0uXx99BhuKILkkbU8RcQAA";

type Look = Omit<ComponentProps<typeof Group>, "ref" | "children">;

export interface GroupShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Holds several layers and treats them as one: line them up, move them together, mask them all at once. */
export function GroupShader({ ref, className, children, paused, ...look }: GroupShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f2e3c6" />
          <Group flow={{ mode: "row", gap: 48, align: "center" }} {...look}>
            <Circle color="#d8472f" radius={0.3} />
            <RoundedRect color="#1f5f6b" width={0.15} height={0.15} rounding={0.04} />
            <Star color="#eaa52c" radius={0.16} sides={5} rotation={270} />
          </Group>
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GroupShader;
