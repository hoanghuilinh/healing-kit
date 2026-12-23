"use client";

import type { ComponentProps } from "react";
import { Prism } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRp4AAABXRUJQVlA4IJIAAACQBACdASoYABIAPok2lkelIyIhMAwAoBEJQBhzEAA6trqVXcuKUWJmUCOMH4AA/vxF3GH4Ejnh5jSKmkdO0mwp6lSsTmtuWvrg/TS8+WalODQFo+KeBMkYRj86eux0q58xA7+qLWplIRTqt4bD8+dsUZW90mbnuL1izYBlK40u1Uh9US7qXDP/Kcb8pw2c6wsIAA==";

type Look = Omit<ComponentProps<typeof Prism>, "ref" | "children">;

export interface PrismShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** White light goes in, every color comes out. The fan turns slowly as you watch. */
export function PrismShader({ ref, className, children, paused, ...look }: PrismShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0a0a0c]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Prism
          position={{ x: 0.06, y: 0.3 }}
          splitPosition={{ x: 0.42, y: 0.5 }}
          beamWidth={0.03}
          spread={0.8}
          intensity={1.8}
          endFalloff={0.9}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PrismShader;
