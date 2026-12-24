"use client";

import { CustomShader, type CustomShaderProps, ImageTexture, type ShaderDefinition } from "shaders/react";
import { defineShader, wgsl } from "shaders/std";
import { cycle, easeInOut, hash22, rotate2 } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/arches.webp";

// Adapted from Shatter, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// The pane is cut into cells around scattered points. Every cycle gets a new `seed`, so it never breaks the same way twice.
// For each pixel, the loop asks which shard has moved on top of it, and reads the picture where that shard came from.
const breakAndMend = defineShader({
  name: "BreakAndMend",
  props: {
    period: { default: 6, description: "How long it takes to break and mend once, in seconds", ui: { type: "range", min: 2, max: 12, step: 0.1, label: "Cycle" } },
    shards: { default: 7, description: "How many shards there are from top to bottom", ui: { type: "range", min: 3, max: 20, step: 1, label: "Shards" } },
    spread: { default: 0.25, description: "How far they fly apart", ui: { type: "range", min: 0, max: 0.3, step: 0.01, label: "Spread" } },
  },
  inputs: { cycle, easeInOut, hash22, rotate2 },
  helpers: wgsl`
    // The cell nearest to q, and how close q is to its edge.
    fn nearestCell(q: vec2f, seed: f32) -> vec3f {
      let base = floor(q);
      var best = vec2f(0.0);
      var d1 = 1e9;
      var d2 = 1e9;
      for (var j = -1; j <= 1; j++) {
        for (var i = -1; i <= 1; i++) {
          let c = base + vec2f(f32(i), f32(j));
          let d = length(q - (c + hash22(c + seed)));
          if (d < d1) { d2 = d1; d1 = d; best = c; } else if (d < d2) { d2 = d; }
        }
      }
      return vec3f(best, d2 - d1);
    }
  `,
  effect: wgsl`
    let c = cycle(time, period);
    let k = easeInOut(sin(c.phase * 3.14159265));
    let scale = vec2f(aspect, 1.0) * shards;
    let gp = uv * scale;
    let base = floor(gp);
    var out = vec4f(0.0);
    var nearest = 1e9;
    // How many cells away a shard can have come from.
    let reach = 2 + i32(ceil(spread * shards * k * 1.4));
    for (var j = -reach; j <= reach; j++) {
      for (var i = -reach; i <= reach; i++) {
        let q = base + vec2f(f32(i), f32(j));
        let fp = q + hash22(q + c.seed);
        let rnd = hash22(q * 1.7 + c.seed);
        let away = normalize(fp - scale * 0.5 + vec2f(1e-4));
        let offset = away * spread * shards * k * (0.4 + rnd.y);
        // A cheap test first: no part of a shard is further than this from its point.
        let fromSeed = gp - fp - offset;
        if (dot(fromSeed, fromSeed) > 2.0) { continue; }
        let angle = (rnd.x - 0.5) * 2.5 * k;
        let local = rotate2(fromSeed, -angle) + fp;
        let cell = nearestCell(local, c.seed);
        if (all(cell.xy == q) && rnd.y < nearest) {
          nearest = rnd.y;
          let tilt = vec2f(cos(angle), sin(angle)) * k * 0.02;
          let px = textureSampleLevel(childTexture, childSampler, local / scale + tilt, 0.0);
          let edge = 1.0 - smoothstep(0.0, 0.06, cell.z);
          out = vec4f(px.rgb + edge * 0.35 * k, px.a);
        }
      }
    }
    return out;
  `,
});

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = typeof breakAndMend extends ShaderDefinition<infer Props> ? Props & { speed: number } : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function BreakAndMend(props: Look) {
  return <CustomShader src={breakAndMend} {...props} />;
}

export interface BreakAndMendShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The picture breaks into shards, they drift apart, and then it all goes back together. Never the same cracks twice. */
export function BreakAndMendShader({ ref, className, children, paused, src = photo, alt, ...look }: BreakAndMendShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#14110f]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <BreakAndMend {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BreakAndMendShader;
