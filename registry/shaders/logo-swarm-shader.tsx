"use client";

import type { ComponentProps } from "react";
import { CustomShader, type CustomShaderProps, type ShaderDefinition, type Text } from "shaders/react";
import { defineShader, p, samplePoints, simulate, text, wgsl } from "shaders/std";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAADwAwCdASoYABIAPrVMn0mnJKMhMAgA4BaJZwDE2CHfUUPxv9DZ4KgAAP73dNx08qu9zn3PHeFqGAo1z0QQfKYUmsuFXWjGqCQY1FSq8Tt9GLxDQv3+l7DtzVd/FyAAAAA=";

// Adapted from LogoSwarm, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `samplePoints` picks a place inside the word for every particle, and the four forces do the rest: a spring back home, a push from the pointer, a little wandering, and drag.
const word = text(p("label"), { font: "800 Inter", size: 0.28 });

const logoSwarm = defineShader({
  name: "LogoSwarm",
  animatedTime: { speed: "speed" },
  props: {
    label: { default: "Murmur", description: "What they spell. A new line is \\n", ui: { type: "text", label: "Text", group: "Text" } },
    color: { default: "#9ad1ff", description: "Color of the particles", ui: { type: "color", label: "Color", group: "Color" } },
    brightness: { default: 2.5, description: "How bright each one is. Where they overlap, the light adds up", ui: { type: "range", min: 0.5, max: 6, step: 0.01, label: "Brightness", group: "Color" } },
    count: { default: 30000, description: "How many particles share the word", ui: { type: "range", min: 5000, max: 60000, step: 1000, label: "How many", group: "Particles" } },
    pointSize: { default: 3, description: "Size of a particle, in pixels on a screen 1080 pixels high", ui: { type: "range", min: 1, max: 6, step: 0.1, label: "Size", group: "Particles" } },
    pushStrength: { default: 1.5, description: "How hard the pointer pushes them away", ui: { type: "range", min: 0, max: 5, step: 0.01, label: "Push", group: "Pointer" } },
    pushRadius: { default: 0.12, description: "How far the pointer reaches, as a part of the frame", ui: { type: "range", min: 0.02, max: 0.4, step: 0.005, label: "Reach", group: "Pointer" } },
    pull: { default: 3, description: "How badly they want to go home", ui: { type: "range", min: 0.5, max: 10, step: 0.1, label: "Pull back", group: "Motion" } },
    settling: { default: 0.7, description: "Low and they overshoot and wobble, high and they glide straight home", ui: { type: "range", min: 0, max: 3, step: 0.01, label: "Settling", group: "Motion" } },
    wander: { default: 0.02, description: "How restless they are when nothing happens", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Wander", group: "Motion" } },
    speed: { default: 1, description: "How fast everything moves. 0 freezes it", ui: { type: "range", min: 0, max: 3, step: 0.01, label: "Speed", group: "Motion" } },
  },
  inputs: {
    word,
    dust: simulate.particles({
      count: p("count"),
      max: 60000,
      mobile: { max: 10000 },
      spawn: samplePoints(word),
      forces: [{ spring: p("pull") }, { cursor: p("pushStrength"), radius: p("pushRadius") }, { wander: p("wander") }, { drag: p("settling") }],
      draw: wgsl`return Point(p.pos, max(pointSize * targetSize.y / 1080.0, 1.0), vec4f(color.rgb * brightness, 1.0));`,
    }),
  },
  paint: wgsl`
    let d = dust(uv);
    return vec4f(d.rgb, min(d.a, 1.0));
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof logoSwarm extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src"> &
  Pick<ComponentProps<typeof Text>, "fontFamily" | "fontWeight" | "italic" | "textTransform" | "fontSize" | "letterSpacing" | "lineHeight" | "textAlign" | "width" | "origin" | "center" | "rotation">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function LogoSwarm(props: Look) {
  return <CustomShader src={logoSwarm} {...props} />;
}

export interface LogoSwarmShaderProps extends Omit<Look, "children" | "label">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** What it says. A new line is \n. */
  label?: string;
}

/** Thirty thousand specks that know which letter they belong to. Push them around and they find their way back. */
export function LogoSwarmShader({ ref, className, children, paused, label = "Murmur", ...look }: LogoSwarmShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0b1022]", className)}
      paused={paused}
      warmup={2500}
      poster={poster}
      layers={
        <LogoSwarm
          label={label}
          color="#ffb46b"
          brightness={1.6}
          pointSize={3.4}
          pushStrength={0.7}
          pushRadius={0.1}
          pull={5}
          {...look}
        />
      }
    >
      <span className="sr-only">{label}</span>
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LogoSwarmShader;
