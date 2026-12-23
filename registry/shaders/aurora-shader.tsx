"use client";

import type { ComponentProps } from "react";
import { Aurora, FloatingParticles } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnQAAABXRUJQVlA4IGgAAAAQBACdASoYABIAPpE8mEiloyIhMBgIALASCWUAACnFk6dSKQdBIoqJwADiAgPUKzW8EVY5dCgIuHF3sbUB8xD/gMjwKDTa/2G78E5z4E+Nk9K4c/Sddv+cArjpxUXNRrMVzjZFB54AAA==";

type Look = Omit<ComponentProps<typeof Aurora>, "ref" | "children">;

export interface AuroraShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Curtains of light that fold and drift across a night sky, with a few stars behind them. */
export function AuroraShader({ ref, className, children, paused, ...look }: AuroraShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#050a18]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <FloatingParticles count={700} particleSize={0.45} speed={0} twinkle={0.8} />
          <Aurora colorA="#7c5cff" colorB="#3ef0a5" colorC="#19b5c9" intensity={85} speed={3} height={130} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default AuroraShader;
