"use client";

import type { ComponentProps } from "react";
import { WorleyNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRo4BAABXRUJQVlA4IIIBAADwBwCdASoYABIAPpFAmEmlo6IhKAqosBIJZACdMoR/d9M6VhS9AEs7Dz+s4v0V7AoVJRvsflAYve5AjM1bimwIkXpa+8Q8KYAA/uilp1cfCpYM0vsW/t5oFhz7KTV2WlHLvnrq8vQQXBy656YfwJ2qYQbaJ7PLR9APTk5iD+NhHPQ9tqETnx9HAHbu5gYItJWPPPwV2mmrQnYdQGPu0FDbOYSDa7UQ1/TlR6a5Lr80GYbvDZmjhuzxD2imAR21poT8Wr+h9OhWJEG++zna4e8z/4cqYr7HkxfPVemJ1W1kMJ/U1DbXhRgS+sNopGTZJIecv6mJEYUHf2M8BkNe/aksxYNXZCL01E2Eje4Ln76hBDMiYTOEfhOuEOxz/52CQSaqxwa/K6yE9unbGwcMPR78H16dM7wGxUGzcD3RitqnlFiF/yZNL8nUkj/KIYBBbsGaDVizOnbj0LWM6sm+NsBO3HtLP8OlMFX7kkuSy+hm24waLDJGxjNoATP65sQyhfgAAA==";

type Look = Omit<ComponentProps<typeof WorleyNoise>, "ref" | "children">;

export interface WorleyNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Distance to the nearest point, drawn as light. These settings give the bright net on the floor of a pool. */
export function WorleyNoiseShader({ ref, className, children, paused, ...look }: WorleyNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <WorleyNoise
          colorA="#e6fff8"
          colorB="#0f7f97"
          scale={4}
          mode="f2MinusF1"
          contrast={1.8}
          balance={0.2}
          speed={0.6}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WorleyNoiseShader;
