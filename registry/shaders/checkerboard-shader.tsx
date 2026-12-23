"use client";

import type { ComponentProps } from "react";
import { Checkerboard } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRlABAABXRUJQVlA4IEQBAADQCACdASoYABIAPrVUo00nJKMiKAgA4BaJYgC26HI/HbXWmAfoB1dvV/r7/szPHBS6P839wHt0+g/9GFMvHL3MCnXhbo3vAdRbtzGUqMcAAP5mOlXoF8pf87HRqBayMD7DDTVnD0R2v+ndpR0EjQryoUi3OjHM7q1q9K3C+4EBvsI1N4VqJkTwQCmw7H/Xq0oLNBsvIDf5aEzG0ITKhoPh+RX9Cp+z4g4V3SYxVbz0kSdEN/I5e1XlIMYJDllmYiSSFtfwyGj6Cqu/kvuW2PNnWkoh/+PYVA5MEh5UxM0KeMn3PFPrjN1xBtAf/FgDdhDLy+YghEpDU0VtV1iPd9HB0zc+84qH+7Vn9yg+KXzF/Ytx+dANDz+10wGTUFsM4FnCAqsA9BA00af5aP/Az80+uIibihUR42fXPCKD9fEZTrsAAAA=";

type Look = Omit<ComponentProps<typeof Checkerboard>, "ref" | "children">;

export interface CheckerboardShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Two colors, taking turns. From kitchen floor to racing flag, depending on the colors. */
export function CheckerboardShader({ ref, className, children, paused, ...look }: CheckerboardShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Checkerboard colorA="#f6ead3" colorB="#2f6f63" cells={8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CheckerboardShader;
