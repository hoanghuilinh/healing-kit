"use client";

import type { ComponentProps } from "react";
import { ChannelBlur, Flower, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAABQBQCdASoYABIAPpE6mUiloyKhMBgIALASCWcAvdMsGGCZrCRxhb24ymWzF+pNQf9mXYAA/vtuezXPK4lx1LVDCFD3btGun1PZTwwSyVzX6trX+uUU2pb5I7AsyudK4Pug3B3lMk7NYAYUpfSxLi0/WmukU+mTWPB29hrK5V6KAO7oySecpRvdN/ZQ1HbUy2D5+fn6w2O2lr0awwWrcnWUdY874dpUVpHitqVCPdT//hEwNMbN81VYhaIRPKB9vZmoOJu3z0cFVzvgAAA=";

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
