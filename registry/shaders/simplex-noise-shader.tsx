"use client";

import type { ComponentProps } from "react";
import { SimplexNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRigBAABXRUJQVlA4IBwBAAAQBwCdASoYABIAPpFCm0olo6IhqAgAsBIJbACdMoR10tDbM288f+GtS1x4HAk2bkijooNrpYTngejeEJmwzCgX8AD+9yDFgVkb5vxdR8FyqqcL0WAKs2/b8in3LASnm5FF0tYs9/96QAccAlIBQe6MDkHtVy7jnlFoLCQFQ1WsuZHM6GVp2b3wbBvSrTRVyoS5rpAGpip2Gkd75EZ/NSslO9AbQc3c8A9NTlcl/+O/2MvN586Qs0tXgrxIHPGXy/JjE8otNSC6vf4Tc5JovH/j8d5dysmSuPWcav0bxFdnO8zxUjySwn6IekUpdbLrd7bf7Q3EX4gwnKovV6EkixeL/P+luFe1hGB65irLe6cIxQYFVf4c1SSH8mPAAA==";

type Look = Omit<ComponentProps<typeof SimplexNoise>, "ref" | "children">;

export interface SimplexNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Smooth noise pushed hard until it turns into slow liquid shapes. */
export function SimplexNoiseShader({ ref, className, children, paused, ...look }: SimplexNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <SimplexNoise
          stops={[
            { color: "#431a4a", position: 0.36 },
            { color: "#d8434e", position: 0.44 },
            { color: "#ff9a4d", position: 0.58 },
            { color: "#ffe0a3", position: 0.72 },
          ]}
          scale={0.8}
          contrast={0.8}
          speed={0.4}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SimplexNoiseShader;
