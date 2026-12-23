"use client";

import type { ComponentProps } from "react";
import { PagePeel } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/stones.webp";

type Look = Omit<ComponentProps<typeof PagePeel>, "ref" | "children" | "amount">;

export interface PagePeelShaderProps extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;
}

/** Lifts the picture by one corner and rolls it away, with the shadow it would cast on the next one. */
export function PagePeelShader({ ref, className, children, paused, src = photo, to, progress, duration, alt, ...look }: PagePeelShaderProps) {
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
        <PagePeel corner="bottom-right" radius={0.16} shading={0.6} {...look} amount={gone}>
          {top}
        </PagePeel>
      )}
    >
      {children}
    </ShaderCut>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PagePeelShader;
