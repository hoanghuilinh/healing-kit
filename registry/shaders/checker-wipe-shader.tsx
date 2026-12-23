"use client";

import type { ComponentProps } from "react";
import { CheckerWipe } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/cup.webp";

type Look = Omit<ComponentProps<typeof CheckerWipe>, "ref" | "children" | "progress" | "invert">;

export interface CheckerWipeShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
  /** Runs the change the other way round. */
  invert?: boolean;
}

/** Half of the squares go first and the other half follow. */
export function CheckerWipeShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, invert = false, ...look }: CheckerWipeShaderProps) {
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
        <CheckerWipe blockSize={0.12} softness={0.2} {...look} progress={gone} invert={back !== invert}>
          {top}
        </CheckerWipe>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CheckerWipeShader;
