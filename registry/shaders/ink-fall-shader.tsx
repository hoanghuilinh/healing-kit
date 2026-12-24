"use client";

import { CustomShader, type CustomShaderProps, type ShaderDefinition } from "shaders/react";
import { defineShader, simulate, wgsl } from "shaders/std";
import { hash11 } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAAAQBACdASoYABIAPrVMn0snJCKhqA1Q4BaJYwC06BDNzQ3PTHPgFuNJAAD+9hLSnMbcYMFfjEPgXmvbOslARZp5Z7ybkg5TohWbdfy2EoQBKEwBYxjPhNn+AUXhTF/nGReqYmsOexb/U8YdRokRs0JgAAA=";

// Adapted from InkFall, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// A real fluid: the water carries the ink along, and the ink's weight moves the water. `inject` lets go of a new drop now and then, `forces` pulls it down. The pointer stirs.
// The colors blend in OKLab, so blue and yellow make green and not gray.
const inkFall = defineShader({
  name: "InkFall",
  props: {
    colorA: { default: "#2b6cff", description: "The first ink", ui: { type: "color", label: "Ink 1" } },
    colorB: { default: "#ff4f7b", description: "The second ink", ui: { type: "color", label: "Ink 2" } },
    colorC: { default: "#ffc83d", description: "The third ink", ui: { type: "color", label: "Ink 3" } },
    water: { default: "#ffffff", description: "What is behind the ink", ui: { type: "color", label: "Water" } },
    strength: { default: 1, description: "How strongly a little ink colors the water", ui: { type: "range", min: 0.2, max: 4, step: 0.05, label: "Strength" } },
    gravity: { default: 0.6, description: "How heavy the ink is", ui: { type: "range", min: 0, max: 2, step: 0.01, label: "Weight" } },
    drops: { default: 1.5, description: "How many drops fall in a second", ui: { type: "range", min: 0.2, max: 4, step: 0.1, label: "Drops per second" } },
    size: { default: 0.035, description: "How large a drop is, as a part of the height", ui: { type: "range", min: 0.01, max: 0.12, step: 0.005, label: "Drop size" } },
  },
  inputs: {
    hash11,
    ink: simulate.fluid({
      velocity: 192,
      dye: { res: 384, space: "oklab" },
      boundary: { floor: "solid", walls: "solid" },
      drain: { floor: 0.04 },
      forces: wgsl`
        return vec2f(0.0, gravity * min(dye.a, 1.0) * 0.6);
      `,
      inject: wgsl`
        let period = 1.0 / max(drops, 0.01);
        let id = floor(time / period);
        let at = vec2f(0.15 + hash11(id) * 0.7, 0.08);
        let pick = hash11(id + 7.0);
        let tint = select(select(colorC, colorB, pick < 0.66), colorA, pick < 0.33);
        let d = distance(cellUV * vec2f(aspect, 1.0), at * vec2f(aspect, 1.0));
        let k = (1.0 - smoothstep(0.0, size, d)) * select(0.0, 1.0, isNew(period));
        return vec4f(tint.rgb, 1.0) * k;
      `,
    }),
  },
  paint: wgsl`
    let c = ink(uv);
    return vec4f(mix(water.rgb, c.rgb, clamp(c.a * strength, 0.0, 1.0)), 1.0);
  `,
});

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = typeof inkFall extends ShaderDefinition<infer Props> ? Props & { speed: number } : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function InkFall(props: Look) {
  return <CustomShader src={inkFall} {...props} />;
}

export interface InkFallShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Three inks fall into a glass of water, curl as they sink, and mix on the way down. */
export function InkFallShader({ ref, className, children, paused, ...look }: InkFallShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      warmup={5000}
      poster={poster}
      layers={
        <InkFall water="#f6efe2" strength={2} gravity={1.6} drops={2.4} size={0.07} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default InkFallShader;
