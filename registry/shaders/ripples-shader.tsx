"use client";

import type { ComponentProps } from "react";
import { Ripples } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRo4AAABXRUJQVlA4IIIAAACQBACdASoYABIAPpFAmkmlo6IhKAqosBIJZzuAHuSDjrfBIpyk4YqfT8dqolAA/vLMdmLJSteK0UyHXDxMsgZfTJu+UrJvnXj0l0uQ07Ht9tjAK8xKM5eD++SyJLhcvVfIdA4P7c+4l45SS96ZB2yhdCGAwOO7k0mVYUjr52MoAAAA";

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
