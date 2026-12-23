"use client";

import type { ComponentProps } from "react";
import { GaborNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmwBAABXRUJQVlA4IGABAADwBwCdASoYABIAPpFAmEmlo6IhKAqosBIJZwATgCuA/sk0p0Rn+o6jfz088L0J7Af6uhqHiPICdL6ltPZ21IJXqG/mWvX8uAAA/ufSQO6DwgNcbk5sf7u7dfAU4YmBliPpWBibUbC+N7RAA074nk67Nps0K6ueb5S/l6C96v0JQBe9wYgd6qL0hxdnz8VshEJgdyzlI+kRJYcDWdrsFc9ERJd9FVZf7sHj5LHFXmxNtPj1uJtue7Do2yZKQLUv71diOvpa21/4VYc6/ZRtkcDBp/uyfYF41qX9N8B2Toq2DX6ixtItkVui7J81QHeDmk9M5T8zq96ZZ3/tEAgZNlVpsibi5fUeRL/Uay5/i+22PrfBQMTncPOSWQcb+Bo7/rz+jkFW4B4CAd3f/+hinUwIEz443M1jXLhmJ6jQksXHkwguBGgXAe72Ei6GAvgcHpPKXsAfXhsvVpQaRC4NAAAA";

type Look = Omit<ComponentProps<typeof GaborNoise>, "ref" | "children">;

export interface GaborNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Stripes that keep bending to follow each other, like a fingerprint or a zebra. */
export function GaborNoiseShader({ ref, className, children, paused, ...look }: GaborNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <GaborNoise colorA="#f3e9d8" colorB="#1f1a17" scale={1} frequency={10} contrast={2.4} speed={0.4} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GaborNoiseShader;
