"use client";

import { CustomShader, type CustomShaderProps } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAADwAwCdASoYABIAPrVMn0mnJKKhMAgA4BaJZQDG9CHfwI374mleMgqAAP70yNJpQUgu9U6C6Tz/FRJjxwu3frJj/2TOLz4HEaY9N2bm2lRN8zfLHK3sXu8FgAA=";

/** The props of the shader above. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function InkTrail(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface InkTrailShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Draw with the pointer. The faster you go, the darker the stroke, and it fades as soon as you look at it. */
export function InkTrailShader({ ref, className, children, paused, ...look }: InkTrailShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#efe6d6]", className)}
      paused={paused}
      poster={poster}
      layers={
        <InkTrail ink="#1d3fbf" fade={0.985} size={0.05} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default InkTrailShader;
