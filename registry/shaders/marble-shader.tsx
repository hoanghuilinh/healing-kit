"use client";

import type { ComponentProps } from "react";
import { Marble } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRhYBAABXRUJQVlA4IAoBAACwBQCdASoYABIAPrVUo00nJKMiKAgA4BaJYwCABwfy9gW4IusHNzAqetWro4xW+PnmfLAnwAAA/sHFGdFFyw6OphVmMXt8IAv8GB6BLCcYhKwZsYJJdPiDLy/cYoqf6C+gpbAKtuEkv+Ew5fIJzANpUyAZzFbtmt1Yp6kbBcUOjTSNPObzqR9SIJGtHjW0VDktzsRDeqmW5nc5EUnbY0t0b3zHuIpNKgsQ3ca8yrcLUWoqvT+m2VHycxBGxMjxxth3YvXgncqwgfu+1LR9U0ymKeAxs5f0ifAHEdWK0b1PJThgqJIDsG2QfqTBQxlPyOglEAf87+JX5c0tCUheZ0o5nTPhHAOzncAAAA==";

type Look = Omit<ComponentProps<typeof Marble>, "ref" | "children">;

export interface MarbleShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Dark green stone with pale veins, the kind old banks are made of. The veins shift if you watch long enough. */
export function MarbleShader({ ref, className, children, paused, ...look }: MarbleShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Marble colorA="#103c34" colorB="#0a2a25" colorC="#e8d9b0" scale={2} turbulence={16} speed={0.02} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default MarbleShader;
