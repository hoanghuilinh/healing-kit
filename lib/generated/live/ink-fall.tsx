"use client";

import { CustomShader, type CustomShaderProps } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAAAQBACdASoYABIAPrVMn0snJCKhqA1Q4BaJYwC06BDNzQ3PTHPgFuNJAAD+9hLSnMbcYMFfjEPgXmvbOslARZp5Z7ybkg5TohWbdfy2EoQBKEwBYxjPhNn+AUXhTF/nGReqYmsOexb/U8YdRokRs0JgAAA=";

/** The props of the shader above, and the speed of its clock. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function InkFall(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface InkFallShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Three inks fall into a glass of water, curl as they sink, and mix on the way down. */
export function InkFallShader({ ref, className, children, paused, ...look }: InkFallShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      warmup={5000}
      poster={poster}
      layers={
        <InkFall water="#f6efe2" strength={2} gravity={1.6} drops={2.4} size={0.07} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default InkFallShader;
