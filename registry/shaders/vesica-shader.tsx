"use client";

import type { ComponentProps } from "react";
import { FilmGrain, SolidColor, Vesica } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAACwBACdASoYABIAPoE2lEelIyIhN/qoAKAQCWMAtOgh8OMwlkVh96JBwksbmJ4AAP77LK3Pw0Tsqd4rB4A0ML8RKaXTrbOBkjZBS6RwM1xdO3Tg5+Cw6ltsCAnObCIIZXmc0tPHQbDr+aSXQxV5RfQ9/C76ghU9/iJBugBm6TWUyld91vWxzkanxT7AAA==";

type Look = Omit<ComponentProps<typeof Vesica>, "ref" | "children">;

export interface VesicaShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Where two circles overlap. Upright it is a leaf, on its side an eye. */
export function VesicaShader({ ref, className, children, paused, ...look }: VesicaShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#eef0d8" />
          <Vesica color="#4a7c43" radius={0.62} spread={0.5} rotation={38} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default VesicaShader;
