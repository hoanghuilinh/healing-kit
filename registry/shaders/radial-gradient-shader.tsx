"use client";

import type { ComponentProps } from "react";
import { RadialGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAACQBQCdASoYABIAPrVKnkmnJCKhMAgA4BaJZgCdMuLEKcAD0AqX6/Hb0H7vyPKz7zmb0qdn5AD+8zLwwzIeQ7juyy3bXe9jj4/lT1bXUtcrmuh8PeiUxlAMkE8JS2ZbAoBb/A4VhuG6WCdS3SwTu/EoipFcRTziN6AAAA==";

type Look = Omit<ComponentProps<typeof RadialGradient>, "ref" | "children">;

export interface RadialGradientShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A gradient that spreads from a point. Low on the screen, it is a sun going down. */
export function RadialGradientShader({ ref, className, children, paused, ...look }: RadialGradientShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <RadialGradient
          stops={[
            { color: "#fff3cf", position: 0 },
            { color: "#ffb25e", position: 0.2 },
            { color: "#e2604a", position: 0.44 },
            { color: "#6d2a56", position: 0.72 },
            { color: "#1c1838", position: 1 },
          ]}
          center={{ x: 0.5, y: 0.92 }}
          radius={1.1}
          colorSpace="oklab"
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RadialGradientShader;
