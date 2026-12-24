"use client";

import { CustomShader, type CustomShaderProps, ImageTexture, type ShaderDefinition } from "shaders/react";
import { defineShader, wgsl } from "shaders/std";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/blocks.webp";

// Adapted from RippleWarp, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `map` answers one question: which place in the picture should be shown here? Return `uv` and nothing changes.
const rippleWarp = defineShader({
  name: "RippleWarp",
  props: {
    center: { default: { x: 0.5, y: 0.5 }, description: "Where the rings start", ui: { type: "position", label: "Center" } },
    amount: { default: 0.015, description: "How much they bend the picture", ui: { type: "range", min: 0, max: 0.06, step: 0.001, label: "Amount" } },
    rings: { default: 30, description: "How close together they are", ui: { type: "range", min: 5, max: 80, step: 1, label: "Rings" } },
  },
  map: wgsl`
    let d = (uv - center) * vec2f(aspect, 1.0);
    let r = length(d);
    // Nothing at the very middle, where there is no outward, and nothing far away.
    let reach = smoothstep(0.0, 0.1, r) * smoothstep(0.8, 0.0, r);
    let wave = sin(r * rings - time * 3.0) * amount * reach;
    return uv + d / max(r, 1e-5) * wave / vec2f(aspect, 1.0);
  `,
});

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = typeof rippleWarp extends ShaderDefinition<infer Props> ? Props & { speed: number } : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function RippleWarp(props: Look) {
  return <CustomShader src={rippleWarp} {...props} />;
}

export interface RippleWarpShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Rings leave the center and bend the picture as they go. Fifteen lines, and the easiest one here to turn into something else. */
export function RippleWarpShader({ ref, className, children, paused, src = photo, alt, ...look }: RippleWarpShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <RippleWarp amount={0.02} rings={36} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RippleWarpShader;
