"use client";

import { CustomShader, type CustomShaderProps } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAAAQBACdASoYABIAPrVKnkmnJCKvMAgB4BaJZwDLpCHgEJPlpLSDYYq7AAD++b2yDKKdT3PgMkHsiOFbtI1C2kT7DpW/1aZr/dxTR9Iza0LNUL9xnHMAAA==";

/** The props of the shader above. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function GalaxyDrift(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface GalaxyDriftShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Up to a hundred thousand stars in three arms, with clouds between them. The camera takes a few minutes to go once around. */
export function GalaxyDriftShader({ ref, className, children, paused, ...look }: GalaxyDriftShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <GalaxyDrift stars={80000} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GalaxyDriftShader;
