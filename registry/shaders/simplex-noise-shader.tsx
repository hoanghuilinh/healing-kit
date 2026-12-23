"use client";

import type { ComponentProps } from "react";
import { SimplexNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRvgAAABXRUJQVlA4IOwAAABwBgCdASoYABIAPrVSn0ynJKKiKAqo4BaJbACxHzQwH1M5v+jct3/AZJefRG+oYhdMv/0BePfJZu5FNSAA/vHq31hzyPQ5GlIdPIkr35dNHDqqigV2gu6Em+VRMxz/RQNDtlsOzzA2tg8grK88W5Q+wv48zv61lTKNNq93L7Qiogt5H+sZV0oy4iAo3iJB6DUz05Yx2vh3Jwmtwj/UhdOaCfnBaIBI/0dzZbNY3oa2RZEMYa39M292b7MzA4Ltg7kLhyelv3rFgU2oCJv4HLRpC02m5EbTdfHolN8oaVkRa9ZA7xm7s2PXOcsAAA==";

type Look = Omit<ComponentProps<typeof SimplexNoise>, "ref" | "children">;

export interface SimplexNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Smooth noise pushed hard until it turns into slow liquid shapes. */
export function SimplexNoiseShader({ ref, className, children, paused, ...look }: SimplexNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <SimplexNoise
          stops={[
            { color: "#431a4a", position: 0.36 },
            { color: "#d8434e", position: 0.44 },
            { color: "#ff9a4d", position: 0.58 },
            { color: "#ffe0a3", position: 0.72 },
          ]}
          scale={0.8}
          contrast={0.8}
          speed={0.4}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SimplexNoiseShader;
