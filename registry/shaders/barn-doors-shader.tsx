"use client";

import type { ComponentProps } from "react";
import { BarnDoors } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/arches.webp";

type Look = Omit<ComponentProps<typeof BarnDoors>, "ref" | "children" | "progress" | "invert">;

export interface BarnDoorsShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
  /** Runs the change the other way round. */
  invert?: boolean;
}

/** Splits the picture down the middle and pulls both halves aside, like opening curtains. */
export function BarnDoorsShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, invert = false, ...look }: BarnDoorsShaderProps) {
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
        <BarnDoors feather={0.04} {...look} progress={gone} invert={back !== invert}>
          {top}
        </BarnDoors>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BarnDoorsShader;
