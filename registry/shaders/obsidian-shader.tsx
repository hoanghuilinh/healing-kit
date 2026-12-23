"use client";

import type { ComponentProps } from "react";
import { Obsidian } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrYAAABXRUJQVlA4IKoAAAAQBQCdASoYABIAPrVMn0snJCKhqA1Q4BaJbAC7AYuGcOi2eLZg9eH9/RsGvci0wzzAAP72jlUQfZL04oH9/X5wVWvtkdaUr8WbFC3EC4ZSuurgfrWw3Gtsp2+YbkoqaiMnqD6uLOm3O6SikTzC++C/LLbfMkPbqoJMeVlRCeJfCV8lflHTEQNse0tgg7CT/mWwlAuI/Ty/Uwll3R8cs41dlWxcil3Yik+AAA==";

type Look = Omit<ComponentProps<typeof Obsidian>, "ref" | "children">;

export interface ObsidianShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Glass that is nearly black until a side turns away from you. Then it burns with color. */
export function ObsidianShader({ ref, className, children, paused, ...look }: ObsidianShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#17171c]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Obsidian
          iridescence={1.2}
          rimWidth={0.7}
          gloss={0.6}
          shape={{
            type: "dodecahedron3D",
            radius: 0.33,
            rotX: 18,
            rotY: { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.12, easing: "linear" },
          }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ObsidianShader;
