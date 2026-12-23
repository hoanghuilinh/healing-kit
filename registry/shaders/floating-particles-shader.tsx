"use client";

import type { ComponentProps } from "react";
import { FloatingParticles, LinearGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAABwBACdASoYABIAPpFCnEqlo6KhqAgAsBIJZ2UWYAjRgQ3tJhxzvRoGm80ZAAD+9S9zGxDPmLW9xNIOTlBe1PQHe5Zd/XJfVSP3uxWqKyKwZowfsYRGsi7pKF+tCJZbRrv4PalycyO7J7EtxhyNaAAA";

type Look = Omit<ComponentProps<typeof FloatingParticles>, "ref" | "children">;

export interface FloatingParticlesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Small lights that wander in roughly the same direction and scatter when the pointer comes near. */
export function FloatingParticlesShader({ ref, className, children, paused, ...look }: FloatingParticlesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <LinearGradient colorA="#0b2a24" colorB="#050d0c" start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} />
          <FloatingParticles
            particleColor="#ffe08a"
            shape="glow"
            count={300}
            particleSize={4}
            speed={0.18}
            angle={70}
            twinkle={0.9}
            cursorStrength={0.6}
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
export default FloatingParticlesShader;
