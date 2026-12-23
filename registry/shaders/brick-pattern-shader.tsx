"use client";

import type { ComponentProps } from "react";
import { BrickPattern } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAACQBACdASoYABIAPrVQoUwnJKMiKAqo4BaJY0wAUKNAACYdZYvK9Ulz48UpCTAA/kgF5IPPWTWPe/hZE9sqh6uAHbtcRTRkSOPXlPibb+j8y1JgBYUVdBfMfzfMCvYtAMHrulYfkj7GBYEJF/cju1OJY4NETxJmKUNAqJCcAAA=";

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
