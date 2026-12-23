"use client";

import type { ComponentProps } from "react";
import { Irradiance, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpIAAABXRUJQVlA4IIYAAAAQBQCdASoYABIAPpE2l0gloqIhMBgMALASCUAVgAE8FzlWcXSTsmmOFObf3wKp4HuAAP6n67UerP2kgd/YdNeJLicvu7f38GAwVdoyvUV/qFw/TAtj6OM0vts31lGU9mcC/KtvkZx+QoPB3EEVl268UI4kf3RiTBPE0gzgH5fe60OigPKAAA==";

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
