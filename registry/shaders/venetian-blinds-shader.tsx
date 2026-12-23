"use client";

import type { ComponentProps } from "react";
import { VenetianBlinds } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/corner.webp";

type Look = Omit<ComponentProps<typeof VenetianBlinds>, "ref" | "children" | "progress" | "invert">;

export interface VenetianBlindsShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
  /** Runs the change the other way round. */
  invert?: boolean;
}

/** Slats close over the picture and the next one is already behind them. */
export function VenetianBlindsShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, invert = false, ...look }: VenetianBlindsShaderProps) {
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
        <VenetianBlinds stripCount={11} angle={90} feather={0.2} {...look} progress={gone} invert={back !== invert}>
          {top}
        </VenetianBlinds>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default VenetianBlindsShader;
