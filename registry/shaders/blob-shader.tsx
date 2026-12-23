"use client";

import type { ComponentProps } from "react";
import { Blob } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRsAAAABXRUJQVlA4ILQAAADwBQCdASoYABIAPrVKnUonJCKhsAgA4BaJbACdMoR7X5BsgFoAASlduUj1HWoqms+Dtmuuwt8YQAD+887HbnwPXlg/uY3RGn8RL6ZOFuKk8wb5GmKg98urNRT2ZgZxxCP9OhLcYdIabvAPo5wleQzif0DQCoXapsj7WI1eqL8w71UQ5Sq8ijk49rZHycv8WriHksNMEWOrg8C9WbN6XxQ/qZftLOKH9WDcsiM0Xj781/8AAAA=";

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
