"use client";

import type { ComponentProps } from "react";
import { Ripples } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnYAAABXRUJQVlA4IGoAAACQBACdASoYABIAPrVQoUwnJKMiKAqo4BaJZwAARYsbH1oHfhSuTZMZjseEXQAA/vB5zGUBG87lIsdQ9m1FV9Nd7JrKp/e5aKRXmFQyy++9xEb0wf12peYE4GjDqR6q14/QUTGFCX5AAAAA";

type Look = Omit<ComponentProps<typeof Ripples>, "ref" | "children">;

export interface RipplesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Rings that spread from a point, raked softly like sand in a stone garden. */
export function RipplesShader({ ref, className, children, paused, ...look }: RipplesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Ripples
          center={{ x: 0.68, y: 0.42 }}
          colorA="#f3e8d6"
          colorB="#dcc6a4"
          speed={0.3}
          frequency={34}
          softness={2}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RipplesShader;
