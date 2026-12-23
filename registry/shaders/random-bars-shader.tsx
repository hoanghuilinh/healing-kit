"use client";

import type { ComponentProps } from "react";
import { RandomBars } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/night.webp";

type Look = Omit<ComponentProps<typeof RandomBars>, "ref" | "children" | "progress" | "invert">;

export interface RandomBarsShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
  /** Runs the change the other way round. */
  invert?: boolean;
}

/** Bars drop out one after another in no order at all. */
export function RandomBarsShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, invert = false, ...look }: RandomBarsShaderProps) {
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
        <RandomBars barCount={26} angle={0} softness={0.3} {...look} progress={gone} invert={back !== invert}>
          {top}
        </RandomBars>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RandomBarsShader;
