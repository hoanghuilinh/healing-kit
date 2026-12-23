"use client";

import type { ComponentProps } from "react";
import { Hologram } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRp4AAABXRUJQVlA4IJIAAACQBACdASoYABIAPpE6mkkloyKhMBgIALASCWcAA+KJB4b5/4XZexpf1odGKAAA/vvcsiSww+Ivcb5qZWa7FZB/fllJ+Uq+FxRr1+RlU16RPD9Mew/pdVyL7XRXy0+lzPneDUFJuQFf/rOOvUE0lOplzbZZwYgeOVuKTbxvUbrMBINcbM1uvRzisFOmhMT4XGAAAA==";

type Look = Omit<ComponentProps<typeof Hologram>, "ref" | "children">;

export interface HologramShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A projection that hums, flickers and never quite holds still. Any shape, or your logo. */
export function HologramShader({ ref, className, children, paused, ...look }: HologramShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#02090c]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Hologram
          color="#6ff2d8"
          brightness={2.2}
          depthLines={0.7}
          scanlines={0.6}
          shape={{ type: "gyroscope3D", radius: 0.36, speed: 0.6, rotX: 18 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default HologramShader;
