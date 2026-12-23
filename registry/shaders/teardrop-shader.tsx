"use client";

import type { ComponentProps } from "react";
import { FilmGrain, SolidColor, Teardrop } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnYAAABXRUJQVlA4IGoAAADQAwCdASoYABIAPpE+mkkloyKhKAqosBIJYwAD4tEK/uUg/dHPY0AA/vitt5Vy+Vq/KHbGzXmpPjM2kT9Y7VVVg5oDOKCoj4z9li1AzYKRyWGKqbiEFRznK4Ex15BRXsrsYQvNIcSiAAAA";

type Look = Omit<ComponentProps<typeof Teardrop>, "ref" | "children">;

export interface TeardropShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Round at the bottom, sharp at the top. Turn it over and it is a map pin. */
export function TeardropShader({ ref, className, children, paused, ...look }: TeardropShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#dcecee" />
          <Teardrop color="#1f7a9c" radius={0.21} height={0.42} rotation={14} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default TeardropShader;
