"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Parallelogram, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpwAAABXRUJQVlA4IJAAAAAQBQCdASoYABIAPpE6l0eloyIhMAgAsBIJZgCxBuAt/+yVQMZKCuNe/SobjvaC488YAP70H/7bEyB/wCif6iRmulYZulU4g9tOhtR0fKt/H4aGAdQLWoELMMOY0+LCLIrHytmzaAnkIoEMpfLJMo0MIfm/yFMvrwfIhK1hSgNj4w5C4XI4j+4ZNn7KqapQAAA=";

type Look = Omit<ComponentProps<typeof Parallelogram>, "ref" | "children">;

export interface ParallelogramShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A box in a hurry. Set the width, the height and how far it leans. */
export function ParallelogramShader({ ref, className, children, paused, ...look }: ParallelogramShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#1f3b57" />
          <Parallelogram color="#ff9f5a" width={0.36} height={0.2} skew={0.18} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ParallelogramShader;
