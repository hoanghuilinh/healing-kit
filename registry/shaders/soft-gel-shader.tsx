"use client";

import type { ComponentProps } from "react";
import { CustomShader, type CustomShaderProps, type Plastic, type ShaderDefinition } from "shaders/react";
import { defineShader, wgsl } from "shaders/std";
import { aaFill, fresnel, normalFromHeight } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAABQBACdASoYABIAPrVKnUmnJCKhMAgA4BaJZgCzr0iBz6ACVSaJV+3bjeUAAP700VWHbAT0jFV0ijeWte9RCsIKyjk5dv5LY6fGO2axo7l4NIFwHtWxPn8wxdvc0y3E1510ybqXopzR+1yg2zriziLRT3btaS/zPRyNYwk8AAA=";

// Adapted from SoftGel, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `surface` fills a shape, flat or solid. `shapeDistance` says how deep inside it this pixel is, `shapeSlope` which way the nearest edge lies, and light does the rest.
const softGel = defineShader({
  name: "SoftGel",
  props: {
    tint: { default: "#7aa8ff", description: "Color of the gel", ui: { type: "color", label: "Tint", group: "Color" } },
    gloss: { default: 0.6, description: "How bright the highlight is", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Gloss", group: "Color" } },
    round: { default: 0.2, description: "How far in from the edge it goes on curving", ui: { type: "range", min: 0.02, max: 0.5, step: 0.01, label: "Roundness", group: "Color" } },
  },
  inputs: { aaFill, fresnel, normalFromHeight },
  surface: wgsl`
    // Steep at the edge, flat once you are far enough in. That is what makes it a pillow and not a tent.
    let steep = 1.0 - smoothstep(0.0, round, -shapeDistance);
    let n = normalFromHeight(-shapeSlope * steep * 1.6, 0.6);
    let light = normalize(vec3f(-0.4, -0.6, 0.7));
    let diffuse = 0.45 + 0.55 * max(dot(n, light), 0.0);
    // Some of the light goes in on one side and comes out on the other. That is the difference to paint.
    let through = max(dot(n.xy, -light.xy), 0.0) * 0.9;
    let spec = pow(max(dot(reflect(-light, n), vec3f(0.0, 0.0, 1.0)), 0.0), 40.0) * gloss;
    let rim = fresnel(n.z, 0.04) * 0.5;
    return vec4f(tint.rgb * (diffuse + through) + vec3f(spec + rim), aaFill(shapeDistance));
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof softGel extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src"> &
  Pick<ComponentProps<typeof Plastic>, "shape" | "origin" | "center" | "scale" | "rotation" | "shapeType">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function SoftGel(props: Look) {
  return <CustomShader src={softGel} {...props} />;
}

export interface SoftGelShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A soft gel with a highlight and a bright rim. It takes any shape, flat or solid, your own SVG or a 3D model. */
export function SoftGelShader({ ref, className, children, paused, ...look }: SoftGelShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f1e4d3]", className)}
      paused={paused}
      poster={poster}
      layers={
        <SoftGel
          tint="#ff5470"
          gloss={0.95}
          round={0.18}
          shape={{ type: "heartSDF", radius: 0.48 }}
          rotation={346}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SoftGelShader;
