"use client";

import type { ComponentProps } from "react";
import { ReactionDiffusion } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnwBAABXRUJQVlA4IHABAACwCACdASoYABIAPrVSo00nJKMiKAgA4BaJaACdMoMYORV5/8SA/mf7AZYB55hnHb0y/ofGt9KewGD1VeY13clqBHcpbj5JtOYbWJN/SsAA4U4PClYKsX7amAgsbxFV8pr+9CWBPQ4SyR73vy+F76+Gs8nRRQ7jDTuswPS/Cp38QDvFyc+uw0X8IMD8alG/q8QdU9LQO2fR8Go7YHtogXUfv2JmzXXbYrLK/MU2y8dS/Yh5zEdmnzbnJ2nEVrQVs8dF2L/d8Oc2/lphs36PBJSpGFvIkfcimhPQMgwRXfflej366dMDHx+FGt061cHf3wJx4wnM61yie75rfr+Mzq5dc/OxX5lZ2pHtDDuJwQcreDn6NQhE6kdncogWD5vMmT8Ehicam0tbb9oxLN61QajWBk/pnJXCKrB8kvWUTCp1k0a9x6mpr7QKG+Jz5VLA29Y9hkzwnFbNO0+H8+OePVLNjRVf/hRje7Nq0tw4rWAAAA==";

type Look = Omit<ComponentProps<typeof ReactionDiffusion>, "ref" | "children">;

export interface ReactionDiffusionShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The chemistry behind zebra stripes and coral. It keeps growing, and grows faster where you draw. */
export function ReactionDiffusionShader({ ref, className, children, paused, ...look }: ReactionDiffusionShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0f3c42]", className)}
      paused={paused}
      warmup={4000}
      poster={poster}
      layers={
        <ReactionDiffusion
          preset="coral"
          colorA="transparent"
          colorC="#ff9a6b"
          colorB="#ffe8cf"
          featureSize={3.4}
          speed={12}
          relief={0.6}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ReactionDiffusionShader;
