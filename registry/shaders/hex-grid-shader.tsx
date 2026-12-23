"use client";

import type { ComponentProps } from "react";
import { HexGrid } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRswAAABXRUJQVlA4IMAAAABQBQCdASoYABIAPpE+m0kloyKhKAqosBIJQBWDa1HGgDoU1eszGOiaVSLxrfhvjtZp6AAA/uGW8OPFwJGp2/OYh4LWKLqFImRBGu1QNnvqg1NrkBxJHBBZF4K1Q2Ibf/xaH9vP+hrEd+j/u/9SVELVgsaq25bYhnrqHICveKyimgn+IUU+TL/6wyH0z4sXTBCSAWiXTtkqX29Xgc1vsYScFo+N0CNpENJLZR/A4B/CJBqACw3sCY3wA9e6Ae8AAAA=";

type Look = Omit<ComponentProps<typeof HexGrid>, "ref" | "children">;

export interface HexGridShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A honeycomb, each cell a slightly different amber. */
export function HexGridShader({ ref, className, children, paused, ...look }: HexGridShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <HexGrid colorA="#e59a1c" colorB="#fff0c2" cells={9} thickness={3} variation={0.45} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default HexGridShader;
