"use client";

import type { ComponentProps } from "react";
import { ChannelBlur, Flower, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAABwBQCdASoYABIAPrVQn0ynJKKiKAqo4BaJZwDHMYxEcGRszexoeMUtKeSjjQT9XFNYL0YAAP74VPcKpWeMevuVQSLqLYM/IIGQ6dJesnsonxUojPcixVg/D/jTetmttn9nckpbbosE+Bskna2ZZT4SA3DAQkTz8ZwdnFdNjXpcBGqsz+udoEDhKK6zG9bReK0Fry5jPxpedOsG9VP5z97lM7V4/gM5joKGQRMjgAA=";

type Look = Omit<ComponentProps<typeof ChannelBlur>, "ref" | "children">;

export interface ChannelBlurShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Blurs red, green and blue by different amounts, so a sharp white line grows a colored glow. */
export function ChannelBlurShader({ ref, className, children, paused, ...look }: ChannelBlurShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#0b0b0d" />
          <Flower color="#0b0b0d" strokeColor="#ffffff" strokeThickness={0.02} radius={0.62} sides={9} innerRatio={0.5} />
          <ChannelBlur redIntensity={0} greenIntensity={30} blueIntensity={80} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ChannelBlurShader;
