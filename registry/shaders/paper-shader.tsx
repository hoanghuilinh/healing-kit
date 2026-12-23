"use client";

import type { ComponentProps } from "react";
import { Circle, Paper, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpYAAABXRUJQVlA4IIoAAACwBACdASoYABIAPrVQoEsnJKMhsBgIAOAWiWIAtRehVgADA1m/EqmSi82ByCoAAP7xxO2lZci9bc4duAg0aKHA2Nlltcau+3hvRz2OPqDrXT9GEKdGlGEWV+6tC5t0UogoQcVGTdenavgwCB1jT7MHwuBbV48z4BUHhE3goNDr9A7l2cwkW/AAAAA=";

type Look = Omit<ComponentProps<typeof Paper>, "ref" | "children">;

export interface PaperShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Gives flat color the tooth of real paper. Works best on large, quiet areas. */
export function PaperShader({ ref, className, children, paused, ...look }: PaperShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f0d9b8" />
          <Circle color="#d8553a" center={{ x: 0.42, y: 0.5 }} radius={0.52} />
          <Circle color="#2b5f66" center={{ x: 0.62, y: 0.5 }} radius={0.52} blendMode="multiply" />
          <Paper roughness={0.5} grainScale={0.8} displacement={0.3} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PaperShader;
