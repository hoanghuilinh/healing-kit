"use client";

import type { ComponentProps } from "react";
import { Crystal, MeshGradient } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRrIAAABXRUJQVlA4IKYAAACQBQCdASoYABIAPpE6mEeloyKhMAgAsBIJagCdMoR4966yQDJAAIMz5n+s52Fp8ehnQTVJgAD+37OPoy9rFMI2Fk+x/f+GV5keN6dQmxuvZTmqvgqKLrDoEFWptJ1EBNGlVD4BbYRut4lfWO5h53WHSLNLHZ4vVZmZ0OWV/xX+Ck6Y2ynRMNJXIH9r4f8jL1++GP+SG1vzVyT8dSmMur09xsDegAAA";

type Look = Omit<ComponentProps<typeof Crystal>, "ref" | "children">;

export interface CrystalShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A cut stone that breaks up whatever is behind it. Lay it over a picture or a gradient. */
export function CrystalShader({ ref, className, children, paused, ...look }: CrystalShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <MeshGradient
            stops={[
              { color: "#12355b", position: 0 },
              { color: "#2a7f9e", position: 0.35 },
              { color: "#f6c28b", position: 0.7 },
              { color: "#d1495b", position: 1 },
            ]}
          />
          <Crystal
            facets={9}
            refraction={1.2}
            dispersion={0.9}
            highlights={0.9}
            shape={{
              type: "gem3D",
              radius: 0.34,
              height: 0.34,
              facets: 8,
              rotX: 24,
              rotY: { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.1, easing: "linear" },
            }}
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
export default CrystalShader;
