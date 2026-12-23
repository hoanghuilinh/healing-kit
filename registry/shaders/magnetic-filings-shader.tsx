"use client";

import type { ComponentProps } from "react";
import { MagneticFilings } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAABQAwCdASoYABIAPrVUo00nJKMiKAgA4BaJZQDCgBZmAY2wQAD+7f9CZlShH59toikuzk/NF2Q4hbnHhbZtP4NTQyYWKK8wyhIjADvW6kMAAAAA";

type Look = Omit<ComponentProps<typeof MagneticFilings>, "ref" | "children">;

export interface MagneticFilingsShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The school experiment: iron filings on paper, and the pointer is the magnet. */
export function MagneticFilingsShader({ ref, className, children, paused, ...look }: MagneticFilingsShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f1ebdf]", className)}
      paused={paused}
      poster={poster}
      layers={
        <MagneticFilings
          colorA="#2a2c30"
          colorB="#c8452b"
          shape="streak"
          count={9000}
          size={1.5}
          reach={0.8}
          strength={2.2}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default MagneticFilingsShader;
