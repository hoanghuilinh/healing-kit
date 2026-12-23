"use client";

import type { ComponentProps } from "react";
import { SunBurst } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRuYAAABXRUJQVlA4INoAAABQBQCdASoYABIAPpE2l0gloqIhMBgMALASCUAXYj/8u5AbcisA75KNzDOLtErEJjqUrwAA+wsiNvrd4z2TNHSzSUCaV7L/mXH1Sm2nUPU/OdM0/2bBH+8IO6deOvrPtwXk5n6eGiUktkl7ixoJ8y63Qfxv9WvkyU3/4h0DoP3KxTfxBjv46HcPQISuhaDwm/JuLhSYn8OoUco56hraZw6oIZZ1xHStCBkQX9zffrTj/aYUXoJMPVzm+AiXQy+h1OwPXSRRGUkTU/kXBIYAwuEyXpoQRsL5k4AAAA==";

type Look = Omit<ComponentProps<typeof SunBurst>, "ref" | "children">;

export interface SunBurstShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Rays from behind the horizon, turning slowly. Straight off an old matchbox. */
export function SunBurstShader({ ref, className, children, paused, ...look }: SunBurstShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <SunBurst
          color="#ffd58a"
          background="#d8432b"
          center={{ x: 0.5, y: 0.96 }}
          rayCount={22}
          softness={0.02}
          radius={1.2}
          feather={0.6}
          speed={0.12}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SunBurstShader;
