"use client";

import type { ComponentProps } from "react";
import { ErosionNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRtIAAABXRUJQVlA4IMYAAAAwBgCdASoYABIAPpE2mEeloqKhMBgMALASCWIAnTKDGDXAf9UAoVdd1GPxL3hmu5toYH/4fIQ8buU8AP7v1rRtAdc7N4db5eLUCs4Qd+mKfz/8/kEDFJdbvEUOeBRYmXhWY2n2a7oMCunbiXm3YTMtLvNgAfQhrCZ4jS1j6y1jKl8wQ5k0/OvePQ/nA6937Wlg86FhozEfMQuVrP0kMYzo2+i0Qo+OV3pryIa2K0XsduUbf4amKlGoHHPyp4ZR7eiJZDZyAAA=";

type Look = Omit<ComponentProps<typeof ErosionNoise>, "ref" | "children">;

export interface ErosionNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Ridges and branching valleys, like land seen from a plane after a thousand years of rain. */
export function ErosionNoiseShader({ ref, className, children, paused, ...look }: ErosionNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <ErosionNoise
          stops={[
            { color: "#0f3b46", position: 0.1 },
            { color: "#2f7f79", position: 0.36 },
            { color: "#e4c48d", position: 0.58 },
            { color: "#fbf1dc", position: 0.86 },
          ]}
          scale={1.2}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ErosionNoiseShader;
