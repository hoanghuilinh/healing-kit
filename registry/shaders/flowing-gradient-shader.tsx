"use client";

import type { ComponentProps } from "react";
import { FlowingGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRhgBAABXRUJQVlA4IAwBAACQBgCdASoYABIAPrVQoEwnJKMiKAqo4BaJbACdMoR7ToLxnzf+fIAIGH4lHFu/c4G3gsxjZn5pyGt5+2z4APwto7TST1AaP5CJQg7Hf/2mBN9hndaMjrKE+dcWGtpp9+oZu8RxUipgsJIpZYeVXyJIqF/F2OxJb92kDmf1hE31XE2jNnVAWgzsk+rQR4dTfYxau9u3C0CY7kjHBidJ0RR5sbdjFve120TQkjMfML36t9ueAO3GdO/CvVCK8Nym4b67Y0gS/Y8wYsA9DPE+xExlVgdgUATbMlmAeZVJEK454NrnNvAMc5yzQPBznIryEMnlOnoQTtMVoP+hiCr/zhllroTR8Ot9x7uVKAAA";

type Look = Omit<ComponentProps<typeof FlowingGradient>, "ref" | "children">;

export interface FlowingGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Wide bands of color that slide over each other like heavy silk. */
export function FlowingGradientShader({ ref, className, children, paused, ...look }: FlowingGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <FlowingGradient colorA="#2a1040" colorB="#7a2f6b" colorC="#f0764a" colorD="#ffd9a0" speed={0.8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FlowingGradientShader;
