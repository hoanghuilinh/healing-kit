"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Heart, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAABQBACdASoYABIAPpE+mUiloyKhMBgIALASCUAPGcBF89Cxx/sGgDXK4JgAAP72AuXlHxDWj0i+VvZkA4WmlzUyGyeolGUs38h/cBG5jjf6Pn/a2YF/uljg2sHaKr7Eg9eyw4szwngAW+uTVYTmgIrWAAA=";

type Look = Omit<ComponentProps<typeof Heart>, "ref" | "children">;

export interface HeartShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A heart. Turn it a little and it looks hand cut. */
export function HeartShader({ ref, className, children, paused, ...look }: HeartShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f8cfc8" />
          <Heart color="#c8233c" radius={0.33} rotation={8} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default HeartShader;
