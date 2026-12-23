"use client";

import type { ComponentProps } from "react";
import { Circle, FilmGrain, Group, Polygon, SolidColor, Star } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpYAAABXRUJQVlA4IIoAAADQBACdASoYABIAPrVQoEwnJKMiKAqo4BaJQBdhxAG7/kUwF/oLugs5BiH8gSJWmAD+83AJw2inPUFHV21K1L7bqlO5HpA+T6wwSP6xdd/KdK9ZsWE2S/wQWhK7V8DpDoHkq6IuNnSKsV6gTXVcQcW22wxfY14D7KNkSQ1xKmSiK/Icj9W5Q/woAAA=";

type Look = Omit<ComponentProps<typeof Group>, "ref" | "children">;

export interface GroupShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Holds several layers and treats them as one: line them up, move them together, mask them all at once. */
export function GroupShader({ ref, className, children, paused, ...look }: GroupShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f2e3c6" />
          <Group flow={{ mode: "row", gap: { unit: "uv", value: 0.12 }, align: "center" }} {...look}>
            <Circle color="#d8472f" radius={0.3} />
            <Polygon color="#1f5f6b" radius={0.13} sides={4} rotation={45} />
            <Star color="#eaa52c" radius={0.16} sides={5} rotation={-90} />
          </Group>
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GroupShader;
