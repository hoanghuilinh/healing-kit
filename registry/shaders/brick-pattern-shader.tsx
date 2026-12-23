"use client";

import type { ComponentProps } from "react";
import { BrickPattern } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqIAAABXRUJQVlA4IJYAAADQBACdASoYABIAPpFAmUmlo6IhKAqosBIJYzuAHWb4AAmHo9XRkEjGw34qvjpRsAD+go5XACh0pq0KAWyHGbWITqZxQgXMwo/cOWfH6WpdkyxdBPPN6Vjki4fr4Ap6o/klCiABJ1WsEZXFpK4/LGzd/SWPFUSkQimOhyATFQD8iLllN8iSD+1T9mt3CIe5blcsStxMMAA=";

type Look = Omit<ComponentProps<typeof BrickPattern>, "ref" | "children">;

export interface BrickPatternShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A brick wall with uneven clay and pale mortar. Rows can slide past each other. */
export function BrickPatternShader({ ref, className, children, paused, ...look }: BrickPatternShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <BrickPattern
          colorBrick="#b5502f"
          colorMortar="#e8d3b9"
          cellsX={7}
          cellsY={12}
          mortar={0.08}
          variation={0.4}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BrickPatternShader;
