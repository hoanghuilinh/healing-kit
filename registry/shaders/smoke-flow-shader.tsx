"use client";

import type { ComponentProps } from "react";
import { SmokeFlow } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrIAAABXRUJQVlA4IKYAAACQBACdASoYABIAPo04mEelIyKhMBgMAKARiWUAnQARD3qPtA6PAhm9SLfy9oAA/vrvof2AKFAsaVZEnYD0ufERfJHsp/H3uJYRWN+H74L+f7iKQe5l0qht/r4c9POqJnMiI2wtMF6ppVmXzFMy7zpccFm5thhdvN+aNFd/OedLV7zfdMmWQ3TR57QhOjlyhhGd9WoPiBHVRdoy6kB498ty38Ke+AAA";

type Look = Omit<ComponentProps<typeof SmokeFlow>, "ref" | "children">;

export interface SmokeFlowShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The pointer is a stick of incense. Move it slowly. */
export function SmokeFlowShader({ ref, className, children, paused, ...look }: SmokeFlowShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0e1016]", className)}
      paused={paused}
      poster={poster}
      layers={
        <SmokeFlow
          colorA="#ffe0b8"
          colorB="#d8574a"
          intensity={1.2}
          emitRadius={0.08}
          detail={26}
          dissipation={0.4}
          gravity={1.2}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SmokeFlowShader;
