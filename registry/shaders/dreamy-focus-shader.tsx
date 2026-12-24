"use client";

import { CustomShader, type CustomShaderProps, ImageTexture, type ShaderDefinition } from "shaders/react";
import { bloom, blur, child, defineShader, p, wgsl } from "shaders/std";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

// Adapted from DreamyFocus, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `blur` and `bloom` are done by the engine, once each. The rest is one question per pixel: how far is it from the sharp band?
const dreamyFocus = defineShader({
  name: "DreamyFocus",
  props: {
    focus: { default: 0.5, description: "Where the sharp band is, from 0 at the top to 1 at the bottom", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Focus height" } },
    softness: { default: 40, description: "How blurred everything else is", ui: { type: ["range", "map"], min: 0, max: 100, step: 1, label: "Softness" } },
    glow: { default: 0.6, description: "How much the bright parts glow outside the band", ui: { type: "range", min: 0, max: 2, step: 0.01, label: "Glow" } },
  },
  inputs: { soft: blur(child, { radius: p("softness") }), halo: bloom(child, { threshold: 0.7, radius: 40 }) },
  effect: wgsl`
    let band = smoothstep(0.05, 0.3, abs(uv.y - focus));
    let base = mix(child, soft(uv), band);
    return vec4f(base.rgb + halo(uv).rgb * glow * band, base.a);
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof dreamyFocus extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function DreamyFocus(props: Look) {
  return <CustomShader src={dreamyFocus} {...props} />;
}

export interface DreamyFocusShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** One band of the picture stays sharp, the rest goes soft and glows. Large things start to look like toys. */
export function DreamyFocusShader({ ref, className, children, paused, src = photo, alt, ...look }: DreamyFocusShaderProps) {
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
          <DreamyFocus focus={0.62} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DreamyFocusShader;
