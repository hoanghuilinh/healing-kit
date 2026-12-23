"use client";

import type { ComponentProps } from "react";
import { SmokeFill } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAAAwBACdASoYABIAPpE8mEelo6KhMAgAsBIJYwDHMCFsCpuikLddFm1EtcAA/vrq027oCHk8DzAJD5PPGw0frkwVHPdl/h7xdYMd3f7FBXIsV9lHT2PZsy1fTzNnG/i6XgveerlZN93KYFBAAAA=";

type Look = Omit<ComponentProps<typeof SmokeFill>, "ref" | "children">;

export interface SmokeFillShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Smoke that curls inside a shape and cannot get out. Stir it with the pointer. */
export function SmokeFillShader({ ref, className, children, paused, ...look }: SmokeFillShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0f0e13]", className)}
      paused={paused}
      warmup={9000}
      poster={poster}
      layers={
        <SmokeFill
          colorA="#ffd5a1"
          colorB="#d8432b"
          emitFrom={{ x: 0.5, y: 0.7 }}
          speed={30}
          spread={60}
          emitRadius={0.08}
          intensity={1}
          dissipation={0.1}
          detail={30}
          colorDecay={0.4}
          gravity={1.4}
          shape={{ type: "circleSDF", radius: 0.38 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SmokeFillShader;
