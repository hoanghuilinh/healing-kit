"use client";

import type { ComponentProps } from "react";
import { Goo } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAADQAwCdASoYABIAPrVQoEsnJKMhsBgIAOAWiUAABc6kgKb1v6N5bAAA/vTLgLEJqBlZVVEhArtQVeQCdMjPn2nAHC6iL7nxlszaxuBNEQCwD95OslPxj4YFKEtBeyMAAAA=";

type Look = Omit<ComponentProps<typeof Goo>, "ref" | "children">;

export interface GooShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Blobs of something wet that stick together and more or less hold a shape. */
export function GooShader({ ref, className, children, paused, ...look }: GooShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f3e9d6]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Goo
          gooColor="#8fce3f"
          translucency={0.7}
          blobScale={0.26}
          bulge={1.2}
          wetness={2.6}
          containment={0.94}
          shape={{ type: "heartSDF", radius: 0.34 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GooShader;
