"use client";

import type { ComponentProps } from "react";
import { CursorTrail } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpQAAABXRUJQVlA4IIgAAADwBACdASoYABIAPpE6mUiloyIhMBgIALASCWYAuzMvxSIAxjh9a9JPfGrckD97r8AA/v1RtvFyJzBkxYEe8azWwwuwYT7H5SD59QSAZCKLfdNfkes1NKTuRXDdmpOc6hIJj8hbXZO1Fymkt7g4PrjaqnLEu3Pht32gSYKO881gcjQlFi/NIQAA";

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
