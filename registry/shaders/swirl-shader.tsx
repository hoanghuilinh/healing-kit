"use client";

import type { ComponentProps } from "react";
import { Swirl } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRswAAABXRUJQVlA4IMAAAABQBgCdASoYABIAPok2lkelIyIhMAwAoBEJaACdMoPHNcL8B5f9GzARvdtamMwyiMXFJB5w8MVefFwfAAD+79eZ3lupV8wyyPsR0w4IFjDPO2w7ewjWPKS4RE1+Wp+PBs85xRJnE2p96tPvuHCxD5kARoZ0JziWBhhcZMeedGa+j3wRVeOBjv/hlkH48b0zHXD4oPD47IYe0t1R8n5YTo6390xyGeXsOup1wsctU4QLGlEtwBxTvPWTlk/wL0gAAAA=";

type Look = Omit<ComponentProps<typeof Swirl>, "ref" | "children">;

export interface SwirlShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Two paints that have been stirred once and are still deciding. */
export function SwirlShader({ ref, className, children, paused, ...look }: SwirlShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Swirl colorA="#0f5e6b" colorB="#f3b36a" speed={0.7} detail={1.6} blend={46} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SwirlShader;
