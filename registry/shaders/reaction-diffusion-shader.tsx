"use client";

import type { ComponentProps } from "react";
import { ReactionDiffusion } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "";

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
