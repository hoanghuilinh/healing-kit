"use client";

import { CustomShader, type CustomShaderProps, type ShaderDefinition } from "shaders/react";
import { defineShader, p, pass, simulate, wgsl } from "shaders/std";
import { fbm3, hash11 } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAAAQBACdASoYABIAPrVKnkmnJCKvMAgB4BaJZwDLpCHgEJPlpLSDYYq7AAD++b2yDKKdT3PgMkHsiOFbtI1C2kT7DpW/1aZr/dxTR9Iza0LNUL9xnHMAAA==";

// Adapted from GalaxyDrift, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `starPos` works out where star number i is from nothing but i and the time, so no star has to be remembered from one frame to the next.
// `view` moves a place in the galaxy to where the camera sees it: x to the right, y up, z away from you. The clouds are drawn at half the size, because they are soft anyway.
const galaxyDrift = defineShader({
  name: "GalaxyDrift",
  animatedTime: { speed: "speed" },
  props: {
    stars: { default: 50000, description: "How many stars there are", ui: { type: "range", min: 5000, max: 100000, step: 1000, label: "Stars" } },
    twist: { default: 3, description: "How tightly the arms are wound", ui: { type: "range", min: 0, max: 8, step: 0.1, label: "Arm twist" } },
    width: { default: 0.8, description: "How wide the arms are. Wide enough, and there are none", ui: { type: "range", min: 0.1, max: 2, step: 0.01, label: "Arm width" } },
    tilt: { default: 30, description: "How high above the disc you are, in degrees. At 90 you look straight down", ui: { type: "range", min: 4, max: 90, step: 1, label: "Tilt" } },
    clouds: { default: 0.6, description: "How thick the clouds between the stars are", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Clouds" } },
    core: { default: "#ffd9a6", description: "Color of the old stars in the middle", ui: { type: "color", label: "Middle" } },
    rim: { default: "#7f8cff", description: "Color of the young ones far out", ui: { type: "color", label: "Rim" } },
    speed: { default: 1, description: "How fast it turns. 0 stops it", ui: { type: "range", min: 0, max: 3, step: 0.01, label: "Speed" } },
  },
  helpers: wgsl`
    const FAR = 1.9;
    const LENS = 1.6;
    fn view(t: f32) -> mat3x3f {
      let a = t * 0.03;
      let b = tilt * 0.0174533;
      let turn = mat3x3f(vec3f(cos(a), 0.0, -sin(a)), vec3f(0.0, 1.0, 0.0), vec3f(sin(a), 0.0, cos(a)));
      let lean = mat3x3f(vec3f(1.0, 0.0, 0.0), vec3f(0.0, cos(b), -sin(b)), vec3f(0.0, sin(b), cos(b)));
      return lean * turn;
    }
    fn starPos(i: u32, t: f32) -> vec3f {
      let id = f32(i);
      let r = 0.03 + pow(hash11(id * 1.31), 1.1) * 1.2;
      let arm = floor(hash11(id * 3.7) * 3.0) * 2.0944;
      let stray = (hash11(id * 5.1) + hash11(id * 6.3) - 1.0) * width;
      let a = arm + stray + twist * log(r + 0.05) - t * 0.08 / max(r, 0.1);
      let h = (hash11(id * 9.3) - 0.5) * (hash11(id * 2.9) - 0.5) * (0.06 + 0.3 * exp(-r * 9.0));
      return vec3f(cos(a) * r, h, sin(a) * r);
    }
  `,
  inputs: {
    hash11,
    fbm3,
    starfield: simulate.particles({
      count: p("stars"),
      max: 100000,
      mobile: { max: 12000 },
      splat: "soft",
      draw: wgsl`
        let home = starPos(index, time);
        let v = view(time) * home + vec3f(0.0, 0.0, FAR);
        if (v.z <= 0.05) { return Point(vec2f(-1.0), 0.0, vec4f(0.0)); }
        let at = v.xy / v.z * LENS;
        // A few are bright, most are dust.
        let shine = 0.25 + 1.6 * pow(hash11(f32(index) * 7.7), 9.0);
        let tint = mix(core.rgb, rim.rgb, smoothstep(0.05, 0.8, length(home)));
        return Point(vec2f(0.5 + at.x * 0.5 / aspect, 0.5 - at.y * 0.5), max((1.5 + shine) / v.z * targetSize.y / 700.0, 1.0), vec4f(tint * shine * 1.4 / v.z, 1.0));
      `,
    }),
    mist: pass(
      wgsl`
        let ray = normalize(vec3f((uv.x - 0.5) * 2.0 * aspect / LENS, (0.5 - uv.y) * 2.0 / LENS, 1.0));
        let back = transpose(view(time));
        var light = vec3f(0.0);
        for (var s = 0; s < 40; s++) {
          let q = back * (ray * (FAR - 1.3 + f32(s) * 0.065) - vec3f(0.0, 0.0, FAR));
          let r = length(q.xz);
          let disc = exp(-abs(q.y) * 14.0) * (1.0 - smoothstep(0.2, 1.25, r));
          let puff = max(fbm3(q * 3.0 + vec3f(0.0, 0.0, time * 0.02), 4) + 0.15, 0.0) * disc * clouds;
          light += mix(core.rgb, rim.rgb, smoothstep(0.0, 0.7, r)) * puff * 0.09;
          light += core.rgb * exp(-dot(q, q) * 60.0) * 0.12;
        }
        return vec4f(light, 1.0);
      `,
      { scale: 0.5 },
    ),
  },
  paint: wgsl`
    return vec4f(starfield(uv).rgb + mist(uv).rgb, 1.0);
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof galaxyDrift extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function GalaxyDrift(props: Look) {
  return <CustomShader src={galaxyDrift} {...props} />;
}

export interface GalaxyDriftShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Up to a hundred thousand stars in three arms, with clouds between them. The camera takes a few minutes to go once around. */
export function GalaxyDriftShader({ ref, className, children, paused, ...look }: GalaxyDriftShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <GalaxyDrift stars={80000} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GalaxyDriftShader;
