"use client";

import type { ComponentProps } from "react";
import { FilmGrain, Flower, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpwAAABXRUJQVlA4IJAAAACQBACdASoYABIAPrVIn0unI6KhsBgIAOAWiWwAsR6EfD+6ABU3L80e6S/PJWAA9weo82A22a4ouqqofNA97HFOq1Heei9i4pYwCgVYg9S9d7PSMKgWY2dBSV6p4FUKf5eJgS7R9x1lqkoW+NVnQknlLns/FfOTSPb4J9lxeN0tFeEUZ/d3tkhT80IX5UYAAAA=";

type Look = Omit<ComponentProps<typeof Flower>, "ref" | "children">;

export interface FlowerShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Petals around a middle. Three for a clover, twelve for a daisy. */
export function FlowerShader({ ref, className, children, paused, ...look }: FlowerShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#e76f51" />
          <Flower color="#fff0d2" radius={0.42} sides={8} innerRatio={0.52} rotation={11} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default FlowerShader;
