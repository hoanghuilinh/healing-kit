"use client";

import type { ComponentProps } from "react";
import { FilmGrain, RoundedRect, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpYAAABXRUJQVlA4IIoAAABQBACdASoYABIAPpE8mEelo6KhMAgAsBIJQBWGbIBp2pWPBgGk0ExiuPWAAP7o4sP5Em3t8y96FfzC9+vysHBIjcvPZtLnLobW9IL3uPKysQDKaPbLTKE39yF2ln9hJO6S4apiuaGXzt1q0rcRARt43RVOzxtSQUrqgFfsqsk+4EXVBQqoA3EAAAA=";

type Look = Omit<ComponentProps<typeof RoundedRect>, "ref" | "children">;

export interface RoundedRectShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A box with round corners. As a mask, it cuts any other layer into a card. */
export function RoundedRectShader({ ref, className, children, paused, ...look }: RoundedRectShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#8c2f39" />
          <RoundedRect color="#f9dcc4" width={0.4} height={0.27} rounding={0.09} rotation={352} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RoundedRectShader;
