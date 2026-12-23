"use client";

import type { ComponentProps } from "react";
import { Boids, LinearGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnYAAABXRUJQVlA4IGoAAACwBACdASoYABIAPok2lUelIyIhN/VYAKARCUAY5HIUgAHGWHVCh+v0QhhbLbAAAP7xDCFDhrm+KnjDrOfZFlke1w0xL92exG7AVoMZu7XsqSQHIP90LQgr4NWuAm9WpShyoAms9bPAN/wA";

type Look = Omit<ComponentProps<typeof Boids>, "ref" | "children">;

export interface BoidsShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Two thousand birds at dusk, each one only watching its neighbors. Scare them with the pointer. */
export function BoidsShader({ ref, className, children, paused, ...look }: BoidsShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      warmup={2500}
      poster={poster}
      layers={
        <>
          <LinearGradient
            stops={[
              { color: "#2b2f5a", position: 0 },
              { color: "#a5527a", position: 0.45 },
              { color: "#f7a271", position: 0.78 },
              { color: "#ffd9a0", position: 1 },
            ]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            colorSpace="oklab"
          />
          <Boids colorA="#1d1730" colorB="#fff1d6" agentShape="arrow" count={2000} size={1.2} speed={1.6} {...look} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default BoidsShader;
