"use client";

import { CustomShader, type CustomShaderProps, type ShaderDefinition } from "shaders/react";
import { defineShader, events, wgsl } from "shaders/std";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAACwAwCdASoYABIAPrVMoEsnJCMhsBgIAOAWiWUAs4AVRJi7SBAUAAD+8NGY9FGLf6Hjfblb0vTDKS6XIZVft+CKdvNiCREBMQvH0XQglm4LlzIj9v8wAA==";

// Adapted from ClickRipples, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `events` keeps the last eight presses. For each one, e.xy is where it was and e.z how many seconds ago.
const clickRipples = defineShader({
  name: "ClickRipples",
  props: {
    color: { default: "#ffffff", description: "Color of the rings", ui: { type: "color", label: "Color" } },
    width: { default: 0.006, description: "How wide a ring is, as a part of the height", ui: { type: "range", min: 0.002, max: 0.08, step: 0.001, label: "Width" } },
    fill: { default: 0, description: "How much color stays inside a ring", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Fill" } },
    speed: { default: 0.5, description: "How fast a ring grows", ui: { type: "range", min: 0.1, max: 2, step: 0.01, label: "Ring speed" } },
  },
  inputs: { clicks: events("click", { max: 8, maxAge: 3 }) },
  paint: wgsl`
    var c = 0.0;
    for (var i = 0; i < 8; i++) {
      let e = clicks(i);
      if (e.z < 0.0) { continue; }
      let d = length((uv - e.xy) * vec2f(aspect, 1.0)) - e.z * speed;
      let ring = 1.0 - smoothstep(width * 0.5, width * 0.5 + 0.003, abs(d));
      let inside = 1.0 - smoothstep(0.0, 0.003, d);
      c += max(ring, inside * fill) * exp(-e.z * 1.5);
    }
    return vec4f(color.rgb, clamp(c, 0.0, 1.0));
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof clickRipples extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function ClickRipples(props: Look) {
  return <CustomShader src={clickRipples} {...props} />;
}

export interface ClickRipplesShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Press anywhere and a ring opens from there. Eight at once, so a drumroll works too. */
export function ClickRipplesShader({ ref, className, children, paused, ...look }: ClickRipplesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f3e2cb]", className)}
      paused={paused}
      poster={poster}
      layers={
        <ClickRipples color="#d8432c" width={0.012} fill={0.4} speed={0.25} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ClickRipplesShader;
