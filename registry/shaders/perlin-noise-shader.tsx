"use client";

import type { ComponentProps } from "react";
import { PerlinNoise } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRiIBAABXRUJQVlA4IBYBAABQBwCdASoYABIAPpFAmUmlo6IhKAqosBIJZgCdMoMu0ZPGA2wHNAag16AB+AB3auNj6kJ1sJ+Osi69xJv1qtZgZYsAAP7gCw+cqXXwvDK+24Nrtc4VNpjEXOww4rmPenwWzqIGwqz5Qkoq1TQf0Fea5IHHfHreb38BVEZ4bY5FVdOwx7tVnVib55ZKO9uH07Gft7Cuidvnn3jvyslU68TgVnq0j6VBSG5l0qrRAOrooUh6SVQPxC+U+fScRZOqgTB//OHDQtzhHmoQbrPF0jmcMfZ937G4pIBtYzYXo3mW+KrH2g1crvlZ3RFRpDY5ogLc1wWQL4TCOCt1RG5Ogkt8ABOnJeKSiRafOU0wKvVQgdh0hIAAAA==";

type Look = Omit<ComponentProps<typeof PerlinNoise>, "ref" | "children">;

export interface PerlinNoiseShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The classic smooth noise. In these colors it reads as a weather map. */
export function PerlinNoiseShader({ ref, className, children, paused, ...look }: PerlinNoiseShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <PerlinNoise
          stops={[
            { color: "#143a5a", position: 0.22 },
            { color: "#2a7f8e", position: 0.4 },
            { color: "#9fd0a5", position: 0.52 },
            { color: "#f3d27a", position: 0.66 },
            { color: "#e2694a", position: 0.82 },
          ]}
          scale={1.2}
          speed={0.4}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default PerlinNoiseShader;
