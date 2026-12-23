"use client";

import type { ComponentProps } from "react";
import { CursorTrail } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnYAAABXRUJQVlA4IGoAAADQBACdASoYABIAPqVAm0mmI6KhN/qoAMAUiWoAxNgh38MKYAJ16ut6U3TcEoWlTAD++Qu33HhatIqW5L8omeS51Yv4QZauKr8N5I+DolynDIOTzcZb7bZIPvqlPSAnZdqoRlAVKgUvooAA";

type Look = Omit<ComponentProps<typeof CursorTrail>, "ref" | "children">;

export interface CursorTrailShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A ribbon of color that chases the pointer and narrows as it falls behind. */
export function CursorTrailShader({ ref, className, children, paused, ...look }: CursorTrailShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#121019]", className)}
      paused={paused}
      poster={poster}
      layers={
        <CursorTrail colorA="#ffd27a" colorB="#e0415f" radius={2} length={2} softness={0.4} shrink={0.7} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CursorTrailShader;
