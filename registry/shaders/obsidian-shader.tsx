"use client";

import type { ComponentProps } from "react";
import { Obsidian } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRtIAAABXRUJQVlA4IMYAAACQBQCdASoYABIAPpE+mUmloyIhKAqosBIJbACw+BOW+Ax6A3qoSdqyGTS9zQBUeBS13tniIAD++cVPdfypkNkftVOG5McjoM0lU5GkepgP/K6PrdPMWYavnrdqJ+sKCKncInqvoYP4Ls3WXnkXgS1X6YgFVgisrfC/w6gherhU1JCxtQD790c30HEeo4eSlGCWhPz9TbmYoP5y7vvy5dIp+fu30HigHPXdvcxtNwz84hEmw/QM+xGlcq+iNnulyHu4sX4gAAA=";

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
