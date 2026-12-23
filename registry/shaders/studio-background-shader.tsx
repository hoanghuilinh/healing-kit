"use client";

import type { ComponentProps } from "react";
import { StudioBackground } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoIAAABXRUJQVlA4IHYAAADQBACdASoYABIAPpE+nEkloyMhKAqosBIJQBOmUAArmyTXuuY9saC6no+ZHR0zqAD+wCQ2bYkyGhUZqEfIdHxHInmNQftkxITFys5OFFWL5J1bQdt9GExtzTIELITeYfNJyG0DbvyGaX1FQQd80AXxNmYNIAAA";

type Look = Omit<ComponentProps<typeof StudioBackground>, "ref" | "children">;

export interface StudioBackgroundShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The curved paper wall behind a product photo, with three lamps you can move and tint. */
export function StudioBackgroundShader({ ref, className, children, paused, ...look }: StudioBackgroundShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <StudioBackground
          color="#efdcc6"
          keyColor="#fff0d9"
          keyIntensity={24}
          fillColor="#f3c19d"
          fillIntensity={34}
          backColor="#e39a77"
          backIntensity={48}
          brightness={30}
          center={{ x: 0.5, y: 0.74 }}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default StudioBackgroundShader;
