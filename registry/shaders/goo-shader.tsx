"use client";

import type { ComponentProps } from "react";
import { Goo } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAAAwBACdASoYABIAPpE+mUilo6KhMBgIALASCUAYUAId/HH9ex/owFZFBUAA/vlp7Y7ufNKGeB6CCP21QweGLaEGowG8jQvmWGqouCGoDP0nyGphi/XJXrTcBx56hEvOSqAwD7RwljEJVWsAAAA=";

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
