"use client";

import type { ComponentProps } from "react";
import { WaveletNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRv4AAABXRUJQVlA4IPIAAADwBACdASoYABIAPrVSok0nJKMiKAgA4BaJZQC06YsiLbuTt+iuX7etSF8JQbcT9fgA/XYZYgv92cb6DE9vGtIHVh/zkLRU0vLZJU3uujTwWOAM6jNxOF49ggFM1dByHlMxqFDsuI99cU0ojmPbxDdl6xna49YFxE69q4Y6zm0+HdzdeMJ5G6YKLWO4qbm+46sS+eRcbqBOtXEETir1BE4nn9+Rm4RzvYdn5hqu1w9WtecXmF8Qze00rTMQuefNCUVyy9NTVXJ8icja0QeIqSO1FVMftHV+UkAlAKwBANr5JC2uzhzxsCQXb3Q0f4ibfiAAAA==";

type Look = Omit<ComponentProps<typeof WaveletNoise>, "ref" | "children">;

export interface WaveletNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Overlapping ripples that look combed, somewhere between fur and wind on water. */
export function WaveletNoiseShader({ ref, className, children, paused, ...look }: WaveletNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <WaveletNoise
          stops={[
            { color: "#08242f", position: 0.25 },
            { color: "#12606b", position: 0.45 },
            { color: "#6bc0ad", position: 0.65 },
            { color: "#f2ecd0", position: 0.88 },
          ]}
          scale={1.1}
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
export default WaveletNoiseShader;
