"use client";

import type { ComponentProps } from "react";
import { Spiral } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrIAAABXRUJQVlA4IKYAAAAwBQCdASoYABIAPrFIoEmnJCMhMBgMAOAWCWoAuy9tpAAONsZFHhcuZISog/vA1pV+AAD+9wKn3Z5siujPPI1RoWolGQVyses+13kR5jCiTKnGvLTcUyjSq7alrIkulajH+abzcXk7B1cKchEknR15qP+OSLgR9+8ly2XhUTkJ5LKM/9b+KT/IfrQYTila3j1NQMFclY0MCA527Ic8rLzzQiAAAAAA";

type Look = Omit<ComponentProps<typeof Spiral>, "ref" | "children">;

export interface SpiralShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A spiral that turns without getting anywhere. Slow it down before you stare at it. */
export function SpiralShader({ ref, className, children, paused, ...look }: SpiralShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Spiral colorA="#c93b2b" colorB="#fbeedb" speed={0.4} scale={0.8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SpiralShader;
