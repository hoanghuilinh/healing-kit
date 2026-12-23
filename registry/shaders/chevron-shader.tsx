"use client";

import type { ComponentProps } from "react";
import { Chevron } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRhYBAABXRUJQVlA4IAoBAABwCACdASoYABIAPrVOoUwnJCMiKAqo4BaJQAlwB/2u67KoP0fuWf+Z9q7+X8V/9v6WfnM+qv9M/Yd/UAJ4YAkSWm+i4yMqffwZN5oAAP1Rt0ZxOUTY3vNRQI9c3zyzLwxY0rI0uINjuYbZWfETLQLOFhLCHvg1CoX/hwRKG5pTFvyHMphZ5oYlOh8e2//rG65OuNKP41FV4QyP3tEazN20DCa+hLSFBJGDl99vP3o+Mq8PtXu3y/9mYnQ57qlGVPO9dFyQKZG0yfNVbeveHS46AmuAFLvp0afalDEWVt3KwUo7EdpArpNFA9mBfE4iYg6n3DdEmnZWg8m/wyIfi15d29GWLkFxgcgAAA==";

type Look = Omit<ComponentProps<typeof Chevron>, "ref" | "children">;

export interface ChevronShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Zigzag stripes that march slowly upward, or stand still if you ask them to. */
export function ChevronShader({ ref, className, children, paused, ...look }: ChevronShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Chevron colorA="#1d2f4f" colorB="#f2b23e" count={7} balance={0.42} speed={0.12} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ChevronShader;
