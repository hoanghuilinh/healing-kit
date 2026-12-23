"use client";

import type { ComponentProps } from "react";
import { Smoke } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoAAAABXRUJQVlA4IHQAAAAwBACdASoYABIAPo02lkelIqIhN/VYAKARiWcAygAQqga37z74DXjVoEAA/vrq7gPGEBXyWkmo1+KEJd2IHFFKehyok74XH+YfFDpzB9d+sEKCN1Crmx6KKcaY1qwyjVRLuQVcC/APYaZGzxRGh3wd9tH4AA==";

type Look = Omit<ComponentProps<typeof Smoke>, "ref" | "children">;

export interface SmokeShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Smoke from somewhere below the frame, curling as it climbs. Wave it away with the pointer. */
export function SmokeShader({ ref, className, children, paused, ...look }: SmokeShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#101013]", className)}
      paused={paused}
      warmup={9000}
      poster={poster}
      layers={
        <Smoke
          colorA="#ffe3c2"
          colorB="#8c5a6e"
          emitFrom={{ x: 0.5, y: 0.96 }}
          speed={40}
          spread={24}
          emitRadius={0.05}
          detail={30}
          dissipation={0.1}
          gravity={2}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SmokeShader;
