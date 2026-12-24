"use client";

import type { ComponentProps } from "react";
import { CustomShader, type CustomShaderProps, FilmGrain, type RoundedRect, type ShaderDefinition, SolidColor } from "shaders/react";
import { defineShader, wgsl } from "shaders/std";
import { sdRoundBox } from "shaders/std/wgsl";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrAAAABXRUJQVlA4IKQAAADwBACdASoYABIAPrVQoUwnJKMiKAqo4BaJbAC1FwG/k8p8iOJWTJt4iS/+qUd3vgAA/vHR7Sf9e8jEKHhXb24Dgdew0dTOsAqhkODOzAuY+S3Z9mDV1iVw9WENQXobk7FRI2bnFZ4F/q8LL78xVuu5V7yabR+z6YFmxUu9A64IPpAPi0PscXySXo8Wvrc9f3B1oGL96kJ6Dqqv7ob2Bs9tWQAAAA==";

// Adapted from Pill, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `shape` returns how far this pixel is from the edge, less than nothing on the inside. The fill, the stroke, the position and the angle come from the engine.
const pill = defineShader({
  name: "Pill",
  props: {
    width: { default: 0.4, description: "Half its width, as a part of the frame", ui: { type: "range", min: 0.05, max: 1, step: 0.01, label: "Width", group: "Shape" } },
    height: { default: 0.15, description: "Half its height, as a part of the frame", ui: { type: "range", min: 0.05, max: 1, step: 0.01, label: "Height", group: "Shape" } },
  },
  inputs: { sdRoundBox },
  shape: wgsl`
    let d = sdRoundBox(p, vec2f(width, height), height);
    return d;
  `,
  bounds: { size: { width: "width", height: "height" } },
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof pill extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src"> &
  Pick<ComponentProps<typeof RoundedRect>, "origin" | "color" | "center" | "rotation" | "softness" | "strokeThickness" | "strokeColor" | "strokePosition" | "colorSpace">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function Pill(props: Look) {
  return <CustomShader src={pill} {...props} />;
}

export interface PillShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A bar with round ends, one line of math long. The place to start if you want to draw a shape of your own. */
export function PillShader({ ref, className, children, paused, ...look }: PillShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f4d6c2" />
          <Pill color="#2c6e6b" width={0.3} height={0.1} center={{ x: 0.36, y: 0.26 }} rotation={325} />
          <Pill color="#d8472f" width={0.3} height={0.1} rotation={325} {...look} />
          <Pill color="#f6b54a" width={0.3} height={0.1} center={{ x: 0.64, y: 0.74 }} rotation={325} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PillShader;
