"use client";

import type { ComponentProps } from "react";
import { CustomShader, type CustomShaderProps, FilmGrain, type RoundedRect, SolidColor } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrAAAABXRUJQVlA4IKQAAADwBACdASoYABIAPrVQoUwnJKMiKAqo4BaJbAC1FwG/k8p8iOJWTJt4iS/+qUd3vgAA/vHR7Sf9e8jEKHhXb24Dgdew0dTOsAqhkODOzAuY+S3Z9mDV1iVw9WENQXobk7FRI2bnFZ4F/q8LL78xVuu5V7yabR+z6YFmxUu9A64IPpAPi0PscXySXo8Wvrc9f3B1oGL96kJ6Dqqv7ob2Bs9tWQAAAA==";

/** The props of the shader above. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src"> &
  Pick<ComponentProps<typeof RoundedRect>, "origin" | "color" | "center" | "rotation" | "softness" | "strokeThickness" | "strokeColor" | "strokePosition" | "colorSpace">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function Pill(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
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
