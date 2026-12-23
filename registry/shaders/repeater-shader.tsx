"use client";

import type { ComponentProps } from "react";
import { Circle, Flower, Repeater, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRjABAABXRUJQVlA4ICQBAABwBgCdASoYABIAPrVQoEwnJKMiKAqo4BaJZACdMoR7WPh1rUA5+PcANVgIkgK0kWa9oi3ghdT35FOmNhgA/uiGdkKuImJtcxd6D1XOObR9F8b9gxr4LQIJgYKltgdi3nPQNxJgQGYc+R+YXus3ZNT5H0hxAWSOGfdF0nbWd4NUJvrQteLjqhxLMqJ+wI79SUaFEl+B0fkkb/itKlf9sIWO2D8RyZo3QbrbM94mFxVCJdI7rg/zkXZ/C5+p+WbuFYjx5+X7lWWpHJJMa5XKsJJUxlP5uXNhQcuhKTXCC/cYRiQHJ0BxjsDvzY3wgqddSZ3M72DfetRMqQUHOMmWN+xXziOGaqc06TveuyUIigU1gwlYZwjd0X/K2inQ1srHnIBQmAAA";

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
