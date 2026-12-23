"use client";

import type { ComponentProps } from "react";
import { InkFlow } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRqIAAABXRUJQVlA4IJYAAABwBACdASoYABIAPpE6mUiloyKhMBgIALASCWMAtOgQ9KpcXNpouiI/MDb0AAD++l+Oclesnhx/ivkv3sah+q7Z8S4KeWVHR5n0PCrGdpHEzHIb3EVqntGlWPuqQ7P2btCy5d+JWwfdZHiOcFtLW0ebKLuXcfqD5imTqY3b7pqwgBvOG+CAtqL40nf4GJJtXO2GbSYAAAA=";

type Look = Omit<ComponentProps<typeof InkFlow>, "ref" | "children">;

export interface InkFlowShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Draw with the pointer and the ink curls away on its own after you let go. */
export function InkFlowShader({ ref, className, children, paused, ...look }: InkFlowShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0f1418]", className)}
      paused={paused}
      poster={poster}
      layers={
        <InkFlow
          colorMode="custom"
          color1="#e4472e"
          color2="#f3b04a"
          color3="#1f8f86"
          radius={0.4}
          force={2}
          curl={12}
          decay={0.18}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default InkFlowShader;
