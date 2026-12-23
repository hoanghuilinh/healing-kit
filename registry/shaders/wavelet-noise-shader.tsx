"use client";

import type { ComponentProps } from "react";
import { WaveletNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRiIBAABXRUJQVlA4IBYBAACQBQCdASoYABIAPpFAm0olo6IhqAgAsBIJZQC91AgOSt9KhUZQD6uO+4SrDYYLDMlQmTXgWAD+RHjJK3+cmgGJmNjSHHZbYk+kTvFlLdnPeKmmjt8M4f++qZezmmvjh3sJN/lPt5TS4Fab0B5U+6NpDYkbzvtyprUmRQgS0cFPP3NYNdmqARolAk41qJ2ND35aL9feUOxMIhJ3PJ6qLXQQTcM/gri4RHqa3vhW4chSIYhNjQ/yHp1wzl/ebuZiGtXs/253qUgj5S051bGEgDF8GwCXL/eC5so7wVdUH1nHhjg5aA5nCszb/HQsJogbC5xqLHrSEKAERuARh5ct3G/GSzPy4lSP7z+Vm3Cxxl10HZbBnQVAAA==";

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
