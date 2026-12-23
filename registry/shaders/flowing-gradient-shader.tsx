"use client";

import type { ComponentProps } from "react";
import { FlowingGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRkABAABXRUJQVlA4IDQBAAAwBwCdASoYABIAPpFAmUmlo6IhKAqosBIJagCdMoR7T4K69GA8v/Ph/P/ARrPMeR/6qWvLazS/+oSo4xQ0kXEnygAA/cU99vt3xWxGgeqie5BYD43JxdueYU33pz927CNQx23xeqgRHLBLXy86xwJu7h5eld2YMV4a+kkn2YqRIWDx6zesv0CuzUY337keQZc71QKxqWCKzz3/aQeAmz9mynh7UGDI3YopvK7h1sg7o9eroyn64chV9yUZI4/sC/if5ExvVYyymsSr2rGlfjytYJ6E6UswzMYruNtp4fj/jzBjH/fWzGL99inFR1I35KWhIyqr2gBrw6VP8Rw99fgQ7LOWg1L/5nvyXPen8z35M3nNCT76ADaHQKNWfqfeys6CgngO8KhuDAsZ75j6mzBTjAAAAA==";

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
