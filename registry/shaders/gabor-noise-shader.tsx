"use client";

import type { ComponentProps } from "react";
import { GaborNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRk4BAABXRUJQVlA4IEIBAADwBgCdASoYABIAPrVQn0ynJKKiKAqo4BaJZwDDO2gK6esBimddj+m/YECZ8wu4dY6FOGbDCx9B89vaPfo4BqYAAP7nw5UCfzhrX9/6XnD71heL/rW/eZdDLT8uCnsDx6xFEx2PxJyej6qsdJDYgtLKtqBVUfD5cBuOOfDP4TCqzabQHYdrM/VfIGv3rkqB8r/ih9DUb4kD1YB0Ao2k6I7we25FdjXhBHqBWUO5fs62gsb/PvB5iEfJ9MRnvny4y7uclP1obcYU/0mz+hqF0B2bNKNat+wWmWe9fp2RMdgBM/dgWxWeNaUsnwPvvcF8AdQD6n0nPkgeO5E4vkhmePc4Y9Wf3CLnDJ+KJDRz//fppthFHP7GZ5fuawJbyr/+O7SUsdOINAUMHnyGG1FiO73mPPezHRW4KdsP5HLUlgJZB/AA";

type Look = Omit<ComponentProps<typeof GaborNoise>, "ref" | "children">;

export interface GaborNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Stripes that keep bending to follow each other, like a fingerprint or a zebra. */
export function GaborNoiseShader({ ref, className, children, paused, ...look }: GaborNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <GaborNoise colorA="#f3e9d8" colorB="#1f1a17" scale={1} frequency={10} contrast={2.4} speed={0.4} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GaborNoiseShader;
