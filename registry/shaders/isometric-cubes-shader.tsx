"use client";

import type { ComponentProps } from "react";
import { IsometricCubes } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRgQBAABXRUJQVlA4IPgAAABQBgCdASoYABIAPpFCnEolo6KhqAgAsBIJYwCdMoM0HSBbXe6jMm5ugcuEhWYfpBde8cuq5O1CNof1AAD+xRrzsnYmlIpT09jnB6rZYsWEEqa2rWR0ZI1GlDXW43GFhMvuy3rO+IBgLv5OOmqNANnwalrjWQGKdicvR8jNTtG4AzrNvrf2qQgjsGbr8FIpd0FUEF008KUC1D8xgT5LYVxu3YYzTf0Ga3s+xpJ8Ma5U/hZAWenG9Z2/PXg6YXhpkZgGyXbRY75U72vyeUJGAObgorM11ppN9V8QA6yYzjwhIMxfNXi/EK1Dxu0V+zDw2fuGlYdRSV4AAA==";

type Look = Omit<ComponentProps<typeof IsometricCubes>, "ref" | "children">;

export interface IsometricCubesShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Stacked cubes, or a floor with holes in it. Your eyes decide, then change their mind. */
export function IsometricCubesShader({ ref, className, children, paused, ...look }: IsometricCubesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <IsometricCubes
          colorA="#f2a65a"
          colorB="#2c7a7b"
          lineColor="#fdf3e1"
          cells={6}
          thickness={2}
          colorVariation={0.7}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default IsometricCubesShader;
