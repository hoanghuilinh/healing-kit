"use client";

import type { ComponentProps } from "react";
import { SmokeFlow } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrQAAABXRUJQVlA4IKgAAACwBACdASoYABIAPrVMn0qnJCKhqA1Q4BaJQBfs7/Acv/zJw2uBtPeg1B2xKigIAP73erc5LPn5fkuyAvMgaYqeVfOCZt2oJ2dFEAcFYwQZ5bZ5Gcpdpm8FqGjYTWb3JexrCBFBJs7/Tw8Ky/XTUBd40MSGRWm45OQ+6q0iqr9DsVVG2ZB5lt5JssRUsFGTH/nmho7e0wV/9PmbBZyl08FqAOgAkIZ0AAA=";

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
