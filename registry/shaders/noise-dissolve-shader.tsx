"use client";

import type { ComponentProps } from "react";
import { NoiseDissolve } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/silk.webp";

type Look = Omit<ComponentProps<typeof NoiseDissolve>, "ref" | "children" | "progress" | "invert">;

export interface NoiseDissolveShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
  /** Runs the change the other way round. */
  invert?: boolean;
}

/** Holes open and grow together, like paper burning or snow melting. */
export function NoiseDissolveShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, invert = false, ...look }: NoiseDissolveShaderProps) {
  return (
    <ShaderCut
      ref={ref}
      className={className}
      paused={paused}
      src={src}
      to={to}
      progress={progress}
      duration={duration}
      alt={alt}
      cut={(top, gone, back) => (
        <NoiseDissolve scale={3.4} softness={0.12} {...look} progress={gone} invert={back !== invert}>
          {top}
        </NoiseDissolve>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default NoiseDissolveShader;
