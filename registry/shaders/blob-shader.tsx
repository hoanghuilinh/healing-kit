"use client";

import type { ComponentProps } from "react";
import { Blob } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRtAAAABXRUJQVlA4IMQAAACQBQCdASoYABIAPpE8mEelo6KhMAgAsBIJagCdMoR7X4AkwAC+/H9eC6dUFHnhgiB6RZSMAAD+914Nspfq1MCQeUXXna3c//lp5ecNXG765KMEK80ZqXm6xbJi5qZXaz/rRtQikxDCmYcrjg7s04CXZmMibYBxpIN0w//qGoQy8nPaMk0gHDmmOzgBEAKujsLUdAz5KDNiFwUzSvxWSVlS/6Vkkl8yDq2e/Mv2lnFMFqcdLCe91ga4hOJkM7mqwzxwAAAA";

type Look = Omit<ComponentProps<typeof Blob>, "ref" | "children">;

export interface BlobShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A rounded shape that keeps changing its mind, lit from one side like a lozenge. */
export function BlobShader({ ref, className, children, paused, ...look }: BlobShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f7e6d4]", className)}
      paused={paused}
      poster={poster}
      layers={
        <Blob
          colorA="#ffb65c"
          colorB="#e63963"
          size={0.62}
          deformation={0.6}
          softness={0.1}
          highlightIntensity={0.6}
          highlightColor="#fff3c9"
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BlobShader;
