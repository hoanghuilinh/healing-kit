"use client";

import type { ComponentProps } from "react";
import { LightEdge } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAABQBACdASoYABIAPrVMn0mnJCKhMAgA4BaJZwDMWCHgQzIBBJDXXDP0CV2AAP74VQMMSuQU4btk48Q2Cuj45L9RKXskLZLpi8rebj9D6qzyG59wV0GKXV4A2v8SZwHxtT6kmPacDjkAWiWs+7JeDrP66rvC5HOJLtQAAA==";

type Look = Omit<ComponentProps<typeof LightEdge>, "ref" | "children">;

export interface LightEdgeShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Light that runs around the outline of a shape. Around a card, it says: this one. */
export function LightEdgeShader({ ref, className, children, paused, ...look }: LightEdgeShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0b0a10]", className)}
      paused={paused}
      poster={poster}
      layers={
        <LightEdge
          stops={[{ color: "#ff7a45", position: 0 }, { color: "#ffd98f", position: 0.5 }, { color: "#2ec4b6", position: 1 }]}
          thickness={0.2}
          bloom={0.45}
          spots={3}
          speed={0.8}
          shape={{ type: "roundedRectSDF", radius: 0.42, height: 0.28, rounding: 0.1 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LightEdgeShader;
