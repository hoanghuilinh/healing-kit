"use client";

import type { ComponentProps } from "react";
import { MeshGradient, Text } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnYAAABXRUJQVlA4IGoAAAAwBACdASoYABIAPpE6mEelo6KhMAgAsBIJZQDImYuk32tmyReMU0Hyh6AA/vpbiUfBu0RVWBYSZojTcAGXi0qNkub2tcD1oS7PCghrmB/chEjdAzvZikSV8OZy4lysR/TbidluyTjj+AAA";

type Look = Omit<ComponentProps<typeof Text>, "ref" | "children" | "text" | "color">;

export interface TextShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** What it says. A new line is \n. */
  text?: string;
}

/** Type from any Google font, drawn by the shader so every other layer can work on it. Here it holds a moving gradient. */
export function TextShader({ ref, className, children, paused, text = "Stay\ngolden", ...look }: TextShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#17110f]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <Text
            id="words"
            visible={false}
            text={text}
            fontFamily="Bricolage Grotesque"
            fontWeight={800}
            fontSize={0.24}
            lineHeight={0.9}
            letterSpacing={-0.02}
            {...look}
          />
          <MeshGradient
            maskSource="words"
            stops={[
              { color: "#ffcf70", position: 0 },
              { color: "#ff7a59", position: 0.35 },
              { color: "#d6456b", position: 0.65 },
              { color: "#3fb8af", position: 1 },
            ]}
            speed={2}
          />
        </>
      }
    >
      <span className="sr-only">{text}</span>
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default TextShader;
