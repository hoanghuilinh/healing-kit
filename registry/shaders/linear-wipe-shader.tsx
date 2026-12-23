"use client";

import type { ComponentProps } from "react";
import { LinearWipe } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/dunes.webp";

type Look = Omit<ComponentProps<typeof LinearWipe>, "ref" | "children" | "progress" | "invert">;

export interface LinearWipeShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
  /** Runs the change the other way round. */
  invert?: boolean;
}

/** One edge crosses the frame, at any angle and as soft as you like. */
export function LinearWipeShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, invert = false, ...look }: LinearWipeShaderProps) {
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
        <LinearWipe angle={24} feather={0.18} {...look} progress={gone} invert={back !== invert}>
          {top}
        </LinearWipe>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LinearWipeShader;
