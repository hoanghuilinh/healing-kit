"use client";

import type { ComponentProps } from "react";
import { Crescent, FilmGrain, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAAAQBACdASoYABIAPrVOo0unJCMhqAqo4BaJYgC7ABEJ7B5XbFHFb4nogAD+9CUex55BgW+EO+9PcDdsaM3t1A+U8v3qozQlJZmQ6OjcO1ut/wC6uLWE/q97EJRzE79nxEyaJkyhfss62eIuTngLnMcUiwcxBGeiKCBFpATDXkex1vyjaTksnCdwAAAAAA==";

type Look = Omit<ComponentProps<typeof Crescent>, "ref" | "children">;

export interface CrescentShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A circle with a bite taken out of it. Move the bite and the moon wanes. */
export function CrescentShader({ ref, className, children, paused, ...look }: CrescentShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#1b2a4a" />
          <Crescent color="#ffd98a" radius={0.34} innerRatio={0.86} offset={0.16} rotation={325} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CrescentShader;
