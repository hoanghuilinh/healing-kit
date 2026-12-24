"use client";

import type { ComponentProps } from "react";
import { CustomShader, type CustomShaderProps, type Plastic } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAABQBACdASoYABIAPrVKnUmnJCKhMAgA4BaJZgCzr0iBz6ACVSaJV+3bjeUAAP700VWHbAT0jFV0ijeWte9RCsIKyjk5dv5LY6fGO2axo7l4NIFwHtWxPn8wxdvc0y3E1510ybqXopzR+1yg2zriziLRT3btaS/zPRyNYwk8AAA=";

/** The props of the shader above. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src"> &
  Pick<ComponentProps<typeof Plastic>, "shape" | "origin" | "center" | "scale" | "rotation" | "shapeType">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function SoftGel(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface SoftGelShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** A soft gel with a highlight and a bright rim. It takes any shape, flat or solid, your own SVG or a 3D model. */
export function SoftGelShader({ ref, className, children, paused, ...look }: SoftGelShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f1e4d3]", className)}
      paused={paused}
      poster={poster}
      layers={
        <SoftGel
          tint="#ff5470"
          gloss={0.95}
          round={0.18}
          shape={{ type: "heartSDF", radius: 0.48 }}
          rotation={346}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default SoftGelShader;
