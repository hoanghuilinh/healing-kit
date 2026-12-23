"use client";

import type { ComponentProps } from "react";
import { SineWave } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRuIAAABXRUJQVlA4INYAAACwBQCdASoYABIAPrVUo00nJKMiKAgA4BaJaACdMoR1ZoAB3X1UBPgqa34apO5w93ZP09sJHOgA/uxaP0F5f0vjpVsPUfh2d3X54eQmElM18IQ8WOYH2N97vFvgq5qX56uSUSFwMh9fCm5yLqND1znMe03jWs73JvCkpnGTuo1If3jaiBN+5hfzUdwjX43mQ5dRv9kOg6qG1fyAjomKuXcddZWWQt4M5P6X9YgnDRNOoAYjLYYPjmumjEzMsry9Wp+ttBg0uKoD4lN0yd/NgIqNJtFRpBQA";

type Look = Omit<ComponentProps<typeof SineWave>, "ref" | "children">;

export interface SineWaveShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Three soft waves, one behind the other. The settings move the one in front. */
export function SineWaveShader({ ref, className, children, paused, ...look }: SineWaveShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0c2a3a]", className)}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SineWave
            color="#1f6f8b"
            amplitude={0.1}
            frequency={0.8}
            speed={0.6}
            position={{ x: 0.5, y: 0.42 }}
            thickness={0.5}
            softness={0.3}
          />
          <SineWave
            color="#58b4ae"
            amplitude={0.13}
            frequency={1.1}
            speed={-0.8}
            position={{ x: 0.5, y: 0.6 }}
            thickness={0.4}
            softness={0.2}
          />
          <SineWave
            color="#ffe3b3"
            amplitude={0.12}
            frequency={0.9}
            speed={1}
            position={{ x: 0.5, y: 0.8 }}
            thickness={0.36}
            softness={0.1}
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
export default SineWaveShader;
