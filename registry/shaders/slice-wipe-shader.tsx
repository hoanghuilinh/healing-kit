"use client";

import type { ComponentProps } from "react";
import { SliceWipe } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/shakshuka.webp";

type Look = Omit<ComponentProps<typeof SliceWipe>, "ref" | "children" | "progress">;

export interface SliceWipeShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
}

/** Cuts the picture into strips that slide out left and right in turn. */
export function SliceWipeShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, ...look }: SliceWipeShaderProps) {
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
      cut={(top, gone) => (
        <SliceWipe sliceCount={9} angle={0} {...look} progress={gone}>
          {top}
        </SliceWipe>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SliceWipeShader;
