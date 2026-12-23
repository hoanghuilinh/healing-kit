"use client";

import type { ComponentProps } from "react";
import { RippleWipe } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/tide.webp";

type Look = Omit<ComponentProps<typeof RippleWipe>, "ref" | "children" | "progress" | "invert">;

export interface RippleWipeShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
  /** Runs the change the other way round. */
  invert?: boolean;
}

/** Rings spread from a point, and each one uncovers a little more. */
export function RippleWipeShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, invert = false, ...look }: RippleWipeShaderProps) {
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
        <RippleWipe rings={9} feather={0.3} {...look} progress={gone} invert={back !== invert}>
          {top}
        </RippleWipe>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RippleWipeShader;
