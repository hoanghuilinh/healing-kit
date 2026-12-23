"use client";

import type { ComponentProps } from "react";
import { DiamondWipe } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/vase.webp";

type Look = Omit<ComponentProps<typeof DiamondWipe>, "ref" | "children" | "progress" | "invert">;

export interface DiamondWipeShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
  /** Runs the change the other way round. */
  invert?: boolean;
}

/** A net of diamonds that open until nothing is left between them. */
export function DiamondWipeShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, invert = false, ...look }: DiamondWipeShaderProps) {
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
        <DiamondWipe size={0.12} feather={0.1} {...look} progress={gone} invert={back !== invert}>
          {top}
        </DiamondWipe>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default DiamondWipeShader;
