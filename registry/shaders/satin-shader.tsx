"use client";

import type { ComponentProps } from "react";
import { Satin } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqIAAABXRUJQVlA4IJYAAABQBACdASoYABIAPpE+l0kloyIhKA1QsBIJYwDKAptIJJEksp3nUtv7/BoAAP7eDnGufBPPy/uOJxOWr2p3ELsefebhbEBIXoYj5aNB95w+BnV+oemaTvUx/f7oeUPQMU9+6J6N/yai5nmjk8HGUOZW0mjGa6xX7BiMoCiGgHWg/2UoHXNM1YJFFW7+HdJh3SYYzLStAAA=";

type Look = Omit<ComponentProps<typeof Satin>, "ref" | "children">;

export interface SatinShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A hanging cloth that breathes in a light wind, with the shine running along the folds. */
export function SatinShader({ ref, className, children, paused, ...look }: SatinShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Satin color="#0d5c4a" highlightColor="#8fe0c1" foldCount={7} foldDepth={0.55} breeze={0.5} speed={0.8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SatinShader;
