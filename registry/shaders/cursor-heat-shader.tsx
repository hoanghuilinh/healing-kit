"use client";

import { CustomShader, type CustomShaderProps, ImageTexture, type ShaderDefinition } from "shaders/react";
import { defineShader, pointerTrail, wgsl } from "shaders/std";
import { blackbody } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/night.webp";

// Adapted from CursorHeat, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `pointerTrail` remembers where the pointer has been and lets it fade. `blackbody` turns that into the colors of hot metal: red, then orange, then nearly white.
const cursorHeat = defineShader({
  name: "CursorHeat",
  props: {
    strength: { default: 0.8, description: "How hot it gets", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Heat" } },
  },
  inputs: { blackbody, trail: pointerTrail({ decay: 0.7, radius: 0.05 }) },
  effect: wgsl`
    let h = trail(uv).x * strength;
    return vec4f(child.rgb + blackbody(h) * h, child.a);
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof cursorHeat extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function CursorHeat(props: Look) {
  return <CustomShader src={cursorHeat} {...props} />;
}

export interface CursorHeatShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** The pointer is a hot poker. Whatever it passes over glows red, then orange, then cools down again. */
export function CursorHeatShader({ ref, className, children, paused, src = photo, alt, ...look }: CursorHeatShaderProps) {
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
          <CursorHeat strength={1} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CursorHeatShader;
