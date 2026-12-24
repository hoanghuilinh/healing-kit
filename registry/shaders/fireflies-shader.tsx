"use client";

import { CustomShader, type CustomShaderProps, ImageTexture, type ShaderDefinition } from "shaders/react";
import { buffer, defineShader, kernel, pass, struct, wgsl } from "shaders/std";
import { hash22, noise2 } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/meadow.webp";

// Adapted from Fireflies, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// Sixty four flies live in a `buffer` on the graphics card. `seed` puts them down once, `move` flies them every frame, and `lights` draws them at half the size.
// Everything around them is black, so `blendMode="linearDodge"` or "screen" leaves only the light.
const Fly = struct("Fly", { pos: "vec2f", vel: "vec2f", glow: "f32" });

const fireflies = defineShader({
  name: "Fireflies",
  props: {
    color: { default: "#ffd966", description: "Color of the light", ui: { type: "color", label: "Color" } },
    size: { default: 1, description: "How large the lights are", ui: { type: "range", min: 0.2, max: 3, step: 0.05, label: "Size" } },
    pull: { default: 0.5, description: "How much they want to be near the pointer. 0 and they do not care", ui: { type: "range", min: 0, max: 2, step: 0.01, label: "Pull" } },
  },
  inputs: {
    hash22,
    noise2,
    flies: buffer(Fly, 64),
    seed: kernel(
      wgsl`
        let r = hash22(vec2f(f32(index), 3.7));
        flies[index] = Fly(r, vec2f(0.0), hash22(r).x);
      `,
      { over: "flies", when: "init" },
    ),
    move: kernel(
      wgsl`
        var f = flies[index];
        let wander = vec2f(noise2(f.pos * 3.0 + time * 0.2), noise2(f.pos * 3.0 - time * 0.2));
        f.vel = f.vel * 0.96 + (wander * 0.3 + (pointer - f.pos) * pull * 0.2) * dt;
        f.pos = clamp(f.pos + f.vel * dt, vec2f(0.0), vec2f(1.0));
        f.glow = 0.5 + 0.5 * sin(time * 3.0 + f32(index));
        flies[index] = f;
      `,
      { over: "flies" },
    ),
    lights: pass(
      wgsl`
        var c = 0.0;
        let near = 0.0004 * size * size;
        for (var i = 0u; i < 64u; i++) {
          let f = flies[i];
          let d = length((uv - f.pos) * vec2f(aspect, 1.0));
          c += f.glow * near / (d * d + near);
        }
        return vec4f(color.rgb * c, 1.0);
      `,
      { scale: 0.5 },
    ),
  },
  paint: wgsl`
    return lights(uv);
  `,
});

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = typeof fireflies extends ShaderDefinition<infer Props> ? Props & { speed: number } : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function Fireflies(props: Look) {
  return <CustomShader src={fireflies} {...props} />;
}

export interface FirefliesShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Sixty four fireflies over a meadow at night. They drift about on their own and come to see what the pointer is. */
export function FirefliesShader({ ref, className, children, paused, src = photo, alt, ...look }: FirefliesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      warmup={2500}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Fireflies size={0.7} blendMode="linearDodge" {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FirefliesShader;
