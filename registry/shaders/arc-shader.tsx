"use client";

import type { ComponentProps } from "react";
import { Arc, FilmGrain, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpoAAABXRUJQVlA4II4AAACQBACdASoYABIAPqVEmkmmJCKhN/qoAMAUiWYArDM0NbAqXtKW6GcofTpugPAA/vYK4Wot/e5eaqfV73ABimB9yX11ee7X169ntWFzRMtbJiwk6jxTsxK7L7KMcVW5Mp8LsQ8nAa2dC2UX7ME6DelzSPLqz4gIOFycJQ3gJkIvq+lCoq9sx1J1neAh+gAA";

type Look = Omit<ComponentProps<typeof Arc>, "ref" | "children">;

export interface ArcShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A slice of a circle. Open it, close it, and it is a pie, a fan or a half moon. */
export function ArcShader({ ref, className, children, paused, ...look }: ArcShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f3dfc1" />
          <Arc color="#2c6e6b" radius={0.4} aperture={262} rotation={128} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ArcShader;
