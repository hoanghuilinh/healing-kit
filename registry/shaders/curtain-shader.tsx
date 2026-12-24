"use client";

import { CustomShader, type CustomShaderProps, ImageTexture, type ShaderDefinition } from "shaders/react";
import { defineShader, op, rasterize, simulate, wgsl } from "shaders/std";
import { fresnel, noise3 } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/tide.webp";

// Adapted from Curtain, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// The cloth is a grid of 48 by 36 points. The first kernel lets each point fall, sway and be pushed. The second runs twelve times a frame and keeps neighbors at the right distance.
// A point holds its place in x and y, its depth in z, and in w whether it is pinned. The top row is.
const cloth = simulate.grid({
  resolution: [48, 36],
  history: 2,
  precision: "full",
  init: wgsl`
    // Pinned closer together than the cloth is wide, the rest of it has to go somewhere: into folds.
    let x = 0.5 + (cellUV.x - 0.5) * 0.92 * (1.0 - gather);
    let z = 0.5 + sin(cellUV.x * 30.0) * 0.06 * sqrt(gather * (1.0 - gather));
    return vec4f(x, 0.02 + cellUV.y * 0.9, z, select(0.0, 1.0, cell.y == 0));
  `,
  step: [
    op.kernel(wgsl`
      let c = read(cell);
      if (c.w > 0.5) { return c; }
      let before = readPrev(cell);
      let breeze = wind * noise3(vec3f(c.xy * 3.0, time * 0.3));
      var push = vec3f(0.0);
      let toPointer = c.xy - pointer;
      let d = length(toPointer * vec2f(aspect, 1.0));
      if (d < 0.2) { push = vec3f(normalize(toPointer + vec2f(1e-5)) * 0.4, 0.6) * pow(1.0 - d / 0.2, 2.0) * length(pointerVelocity); }
      let accel = vec3f(breeze * 0.3, 0.9, breeze) + push * 20.0;
      let next = c.xyz + (c.xyz - before.xyz) * 0.985 + accel * dt * dt;
      return vec4f(next, c.w);
    `),
    op.kernel(
      wgsl`
        let c = read(cell);
        if (c.w > 0.5) { return c; }
        let restX = 0.92 / f32(gridSize.x - 1);
        let restY = 0.9 / f32(gridSize.y - 1);
        var shift = vec3f(0.0);
        var n = 0.0;
        var sides = array<vec2i, 4>(vec2i(1, 0), vec2i(-1, 0), vec2i(0, 1), vec2i(0, -1));
        for (var k = 0; k < 4; k++) {
          let other = cell + sides[k];
          if (other.x < 0 || other.y < 0 || other.x >= gridSize.x || other.y >= gridSize.y) { continue; }
          let rest = select(restY, restX, sides[k].y == 0);
          let apart = read(other).xyz - c.xyz;
          let far = max(length(apart), 1e-5);
          shift += apart * (1.0 - rest / far) * 0.5;
          n += 1.0;
        }
        return vec4f(c.xyz + shift / max(n, 1.0), c.w);
      `,
      { iterations: 12 },
    ),
  ],
});

const curtain = defineShader({
  name: "Curtain",
  props: {
    wind: { default: 0.4, description: "How strong the breeze is", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Wind" } },
    gather: { default: 0.12, description: "How much of its width goes into folds. It hangs itself again when this changes", ui: { type: "range", min: 0, max: 0.4, step: 0.01, label: "Gather" } },
    sheen: { default: 0.3, description: "How much light runs along the folds", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Sheen" } },
  },
  inputs: { noise3, fresnel, cloth, sheet: rasterize(cloth) },
  effect: wgsl`
    let s = sheet(uv);
    if (s.w < 0.5) { return vec4f(0.0); }
    let n = sheet.normal(uv).xyz;
    let base = textureSampleLevel(childTexture, childSampler, s.xy, 0.0);
    let lit = 0.45 + 0.6 * max(dot(n, normalize(vec3f(-0.5, 0.4, 0.8))), 0.0);
    let rim = fresnel(abs(n.z), 0.04) * sheen;
    return vec4f(base.rgb / max(base.a, 0.0001) * lit + rim, 1.0);
  `,
});

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = typeof curtain extends ShaderDefinition<infer Props> ? Props & { speed: number } : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function Curtain(props: Look) {
  return <CustomShader src={curtain} {...props} />;
}

export interface CurtainShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Your picture printed on a cloth that hangs from its top edge. It sways a little, and it gives way when you brush past. */
export function CurtainShader({ ref, className, children, paused, src = photo, alt, ...look }: CurtainShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#d9c7ae]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Curtain gather={0.3} wind={0.6} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CurtainShader;
