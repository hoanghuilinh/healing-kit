"use client";

import type { ComponentProps } from "react";
import { Irradiance, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAACQBACdASoYABIAPrVGnkonI6KhsBgMAOAWiUAVgAGHFrlzYT3rxfwiVz6shQAA/oCAXWyCsZTHAQ4j99/8b0mp81jFLUSh/D8QsuWv4ssGh6mMGb1zwfJOamhJUQiZmuI0VJDZHcXJ/b9suNod5OERjIV7x7rW4qBZpBavEAA=";

type Look = Omit<ComponentProps<typeof Irradiance>, "ref" | "children">;

export interface IrradianceShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Colored lamps behind a dark shape. The light catches the edges and spills across the wall. */
export function IrradianceShader({ ref, className, children, paused, ...look }: IrradianceShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#0d0c12" />
          <Irradiance
            lights={[
              { position: { x: 0.24, y: 0.2 }, color: "#ff8a3c", intensity: 4 },
              { position: { x: 0.8, y: 0.8 }, color: "#19c2ae", intensity: 4 },
            ]}
            reach={5}
            lightRange={2}
            core={1.4}
            shape={{ type: "ringSDF", radius: 0.26, innerRatio: 0.12 }}
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default IrradianceShader;
