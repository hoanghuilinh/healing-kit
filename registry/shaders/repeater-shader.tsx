"use client";

import type { ComponentProps } from "react";
import { Circle, Flower, Repeater, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRigBAABXRUJQVlA4IBwBAADQBgCdASoYABIAPrVUo00nJKMiKAgA4BaJaACdM1jiDR3bcDdAboMNqzCEYNmwXui89JW3cf6uUfVzYBl9SaAA/t71GehTtko9Fi4H3XmVvGGIfOBm8auyv73atQRg5NpeFw0DHRZAtOy8UxnRAFU59VMvRQZaOJm+1EwFmJ/0MQSZrs2b99khEv7MtXi7mtpRfTlx9g8N+d6zMXvh6Th756oxK+l66I78QRAjittKuuqeo8MwVDfiJBSWJTdCxGgXwLNel4n4SjzUJmlbICRbzrF6WqTlA2bIiyKhwOIbbKee6OuHd4Xq1TdDhqS80ip76fOXti0SDPJFoKBeauSVHqr9JaxJeDDmMV/uEgUnR8j0QXAahr3gAqdgAA==";

type Look = Omit<ComponentProps<typeof Repeater>, "ref" | "children">;

export interface RepeaterShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Draw one thing, get a wallpaper. Repeats it in a grid, a ring or a line, each copy a little different. */
export function RepeaterShader({ ref, className, children, paused, ...look }: RepeaterShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f3e4c9" />
          <Repeater
            mode="grid"
            cropLeft={0.36}
            cropRight={0.36}
            cropTop={0.32}
            cropBottom={0.32}
            columns={7}
            rows={5}
            gapX={0.02}
            gapY={0.02}
            stagger={0.5}
            instanceRotation={16}
            jitterRotation={0.4}
            jitterScale={0.16}
            {...look}
          >
            <Flower color="#d8432b" radius={0.16} sides={7} innerRatio={0.5} />
            <Circle color="#f9c65d" radius={0.09} />
          </Repeater>
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RepeaterShader;
