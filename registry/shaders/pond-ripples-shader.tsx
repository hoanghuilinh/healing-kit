"use client";

import { CustomShader, type CustomShaderProps, ImageTexture, type ShaderDefinition } from "shaders/react";
import { defineShader, op, p, pointer, pointerSpeed, simulate, wgsl } from "shaders/std";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/cup.webp";

// Adapted from PondRipples, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// The height of the water is a grid of 192 cells. `op.wave` passes each bump on to its neighbors, `op.splat` pushes the water where the pointer moves, and `slope` says which way it leans.
const pondRipples = defineShader({
  name: "PondRipples",
  props: {
    intensity: { default: 0.04, description: "How much the ripples bend the picture", ui: { type: "range", min: 0, max: 0.2, step: 0.001, label: "Intensity" } },
    shine: { default: 0, description: "How much they catch the light", ui: { type: "range", min: 0, max: 2, step: 0.01, label: "Shine" } },
    radius: { default: 0.5, description: "How large the finger in the water is", ui: { type: "range", min: 0.1, max: 1, step: 0.1, label: "Finger" } },
    decay: { default: 6, description: "How soon the water is calm again", ui: { type: "range", min: 0, max: 20, step: 0.1, label: "Decay" } },
  },
  inputs: {
    field: simulate.grid({
      resolution: 192,
      history: 2,
      step: [op.wave({ damping: p("decay") }), op.splat({ at: pointer(), amount: pointerSpeed({ max: 2 }), radius: p("radius") })],
      derive: { slope: op.gradient() },
    }),
  },
  effect: wgsl`
    let s = field.slope(uv).xy;
    let bent = textureSampleLevel(childTexture, childSampler, uv + s * intensity, 0.0);
    return vec4f(bent.rgb + max(-s.x - s.y, 0.0) * shine * bent.a, bent.a);
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof pondRipples extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function PondRipples(props: Look) {
  return <CustomShader src={pondRipples} {...props} />;
}

export interface PondRipplesShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The picture lies under shallow water. Draw a finger through it and the ripples run to the edge and back. */
export function PondRipplesShader({ ref, className, children, paused, src = photo, alt, ...look }: PondRipplesShaderProps) {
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
          <PondRipples intensity={0.06} shine={0.5} radius={0.6} decay={3} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PondRipplesShader;
