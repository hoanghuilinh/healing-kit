"use client";

import type { ComponentProps } from "react";
import { CurlNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRkABAABXRUJQVlA4IDQBAABwBwCdASoYABIAPpFCm0olo6IhqAgAsBIJQBOmUJBX7F4Zto283ioYzJPJuP7BdpVCBk0HJRgUmOFjkdHSSNoiNwfnoAD+YWRLPKc6YUdG9i/5O7uOz9sbGEOOmpbsWeJ5CSa8No81X5ra4iHIXXTwRlNyUYLTVAnPc2p7wJih+S+fCUnp7L7vwFMRuvu1XSWgWoh25xjG/XwmLyg56oNw6P6m8r7H/z2G5ZYY1/DYsn8FvWJvzBRlSz8gX1ur/CVx1a7NxVR2ULcHUhMTiczYulH5GqdolM7uQdLaIXNvQnbEKbQdcoqSdfAYft6mVvRToh4GBmrDdkftkgYGafz8GHZKfgHIKkKJGg5bTwAQMxmN2n7q1onbLHCUeNwey8CO3SY56COwbtmTwQ7GZd0jVTcgAA==";

type Look = Omit<ComponentProps<typeof CurlNoise>, "ref" | "children">;

export interface CurlNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Currents that never cross, like cream turning in coffee. */
export function CurlNoiseShader({ ref, className, children, paused, ...look }: CurlNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <CurlNoise
          stops={[
            { color: "#2b130b", position: 0.2 },
            { color: "#7a3c1d", position: 0.42 },
            { color: "#d99a5b", position: 0.6 },
            { color: "#f8e7cb", position: 0.8 },
          ]}
          scale={1.2}
          speed={0.5}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CurlNoiseShader;
