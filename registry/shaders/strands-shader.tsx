"use client";

import type { ComponentProps } from "react";
import { Strands } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRowAAABXRUJQVlA4IIAAAAAwBACdASoYABIAPpE8mEelo6KhMAgAsBIJZwC7ACHgXRLZW8pKkZV9f4AA/vrntooUnU71qRrV8MLhDKoq+kZknxn0bzhhoDWe68h0IOEl8gYI47dXQcyEHGWCAggcbRLuDhLDZTip4FlhJoEVAklvWArPhOy2QJ2E0xVS6gAAAA==";

type Look = Omit<ComponentProps<typeof Strands>, "ref" | "children">;

export interface StrandsShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Fine threads of light, plucked like strings between two points. */
export function StrandsShader({ ref, className, children, paused, ...look }: StrandsShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0a0d14]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Strands
          stops={[
            { color: "#ffcf70", position: 0 },
            { color: "#ff7a59", position: 0.4 },
            { color: "#d6456b", position: 0.7 },
            { color: "#3fb8af", position: 1 },
          ]}
          amplitude={2.4}
          frequency={0.4}
          lineCount={12}
          spread={0.35}
          pinEdges
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default StrandsShader;
