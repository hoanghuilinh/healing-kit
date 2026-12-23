"use client";

import type { ComponentProps } from "react";
import { Godrays, LinearGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpoAAABXRUJQVlA4II4AAABwBQCdASoYABIAPrVGnEqnI6KhsBgMAOAWiWUAsR9MQQA8vXlP0vcJV+O7rCAkLGbLb8/MAP4eV2z/NEayiDShpiXtIA5ypXEyPzoG8VW+1cLj9KYnorDYPXoQ7bfaGATwF6OFZDSkOwBlyXtR5lhoabcpmPZrE57uQ8rqOGaZqqC5cu1r3I/sN4CUMwAA";

type Look = Omit<ComponentProps<typeof Godrays>, "ref" | "children">;

export interface GodraysShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Light that falls through a gap somewhere above, with dust moving in it. */
export function GodraysShader({ ref, className, children, paused, ...look }: GodraysShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#04222b]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <LinearGradient colorA="#0f6570" colorB="#031a24" start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} />
          <Godrays
            center={{ x: 0.36, y: -0.25 }}
            density={0.24}
            intensity={0.75}
            spotty={0.8}
            speed={0.4}
            rayColor="#bff5e4"
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GodraysShader;
