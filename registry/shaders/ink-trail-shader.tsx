"use client";

import { CustomShader, type CustomShaderProps, type ShaderDefinition } from "shaders/react";
import { defineShader, previousFrame, wgsl } from "shaders/std";
import { sdSegment } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAADwAwCdASoYABIAPrVMn0mnJKKhMAgA4BaJZQDG9CHfwI374mleMgqAAP70yNJpQUgu9U6C6Tz/FRJjxwu3frJj/2TOLz4HEaY9N2bm2lRN8zfLHK3sXu8FgAA=";

// Adapted from InkTrail, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `previousFrame` hands this layer its own last picture. Keep most of it, lay the new stroke on top, and you have a trail.
// The stroke is a line and not a dot: from where the pointer was one frame ago to where it is now. A fast hand leaves no gaps.
const inkTrail = defineShader({
  name: "InkTrail",
  props: {
    ink: { default: "#ff5a1f", description: "Color of the ink", ui: { type: "color", label: "Ink" } },
    fade: { default: 0.96, description: "How much of it is left after each frame", ui: { type: "range", min: 0.8, max: 0.999, step: 0.001, label: "Stays" } },
    size: { default: 0.03, description: "How wide the brush is, as a part of the height", ui: { type: "range", min: 0.005, max: 0.1, step: 0.001, label: "Brush" } },
  },
  inputs: { sdSegment, last: previousFrame() },
  paint: wgsl`
    let square = vec2f(aspect, 1.0);
    let d = sdSegment(uv * square, pointer * square, (pointer - pointerVelocity * dt) * square);
    let stroke = (1.0 - smoothstep(size * 0.5, size, d)) * min(length(pointerVelocity) * 4.0, 1.0);
    // What was there fades in how much it covers, never in its color.
    let before = last(uv);
    let kept = before.a * fade;
    let laid = stroke * ink.a;
    let alpha = laid + kept * (1.0 - laid);
    let rgb = (ink.rgb * laid + before.rgb * kept * (1.0 - laid)) / max(alpha, 0.0001);
    return vec4f(rgb, alpha);
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof inkTrail extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function InkTrail(props: Look) {
  return <CustomShader src={inkTrail} {...props} />;
}

export interface InkTrailShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Draw with the pointer. The faster you go, the darker the stroke, and it fades as soon as you look at it. */
export function InkTrailShader({ ref, className, children, paused, ...look }: InkTrailShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#efe6d6]", className)}
      paused={paused}
      poster={poster}
      layers={
        <InkTrail ink="#1d3fbf" fade={0.985} size={0.05} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default InkTrailShader;
