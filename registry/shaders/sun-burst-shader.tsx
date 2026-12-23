"use client";

import type { ComponentProps } from "react";
import { SunBurst } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAABQBQCdASoYABIAPrVInUonJCKhsBgMAOAWiWIALv/LsAHpBFTYnKpFOJ+KhHXiMSMTYAAA+wpa5fQSZx9D5MJJGY1L5hGvuO79/hi49csEebMsURZ2ZceF/sKuvlOYedl9A9HfdXVCFYqT5f/6Fesvvpsf//4h0DoP0xVw/xBjv47/iXbxSJAEs37v3s3GM5wzV1cjTn0sevqXt0Z9lpp5TmPMNHFExu1+DrALQRLogsm4pRLjXcc2apA7lGhFS4/o/gqtxJzyIn2AAAA=";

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
