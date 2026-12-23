"use client";

import type { ComponentProps } from "react";
import { CurlNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRhQBAABXRUJQVlA4IAgBAAAQBwCdASoYABIAPrVSo00nJKMiKAgA4BaJQBOmUICsS79pW0debpUMW9Ujd3BhJHypVm5ncAdOokI2RoWAIazhoAD98DiBR3FyqtYH9DQL9c04tjNxH1vVyCNAymBRZtUUMca2DgQ1uviWRPz5lKgSpcowPDDE6Y9dC988+b2ald1wtNWtbI/1U+whqNVadwJJzJetlLuTY1LNe4iJmKgkk0mnLb+RzOlPwuMT19Ydp2I+vHtJrdR7kqkOAu+17ycdO4i5PBFQYuaIpUjLLAd6YLyN2H/jsFzJ7pNf7+A0kvjc3fEEIGiNVy0senNr8Ng6Xr1UdM8C703jq9+68DnSJhpY30gAAAA=";

type Look = Omit<ComponentProps<typeof CurlNoise>, "ref" | "children">;

export interface CurlNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Currents that never cross, like cream turning in coffee. */
export function CurlNoiseShader({ ref, className, children, paused, ...look }: CurlNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <CurlNoise
          stops={[
            { color: "#2b130b", position: 0.2 },
            { color: "#7a3c1d", position: 0.42 },
            { color: "#d99a5b", position: 0.6 },
            { color: "#f8e7cb", position: 0.8 },
          ]}
          scale={1.2}
          speed={0.5}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CurlNoiseShader;
