"use client";

import type { ComponentProps } from "react";
import { Chevron } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRkABAABXRUJQVlA4IDQBAACQCACdASoYABIAPpE+mUkloyIhKAqosBIJQAlwB2xZU3/bLhl/YvuK+IjOL/feoB/ovOq9QH6zewt+gATMJFoPUTlGtpcep9/I+GHQAAD9LA79hkywLueEkM1+tkvK8eoX6Mzs89XFUgNxb/8II/B/x9Ji9DFBSOcNq8WR8awfZHWt1md18u2GPY5G+jfOXtSbBmhm7IjE4n/k51PY7+kDVE//rG65OuNKP41FV4QzZ8Yv4RrzoitdI4r7Go3GJXFhxtF0aC9eDfhYf7GzfDrY4obRHkzworfmJtOjZz8KDfTga6sGy29S1f7xAqHUsoVhnzfcizGilnnJMz6OB3QqKDHJCU6qBMur/M51rUd4hZSZeNlyPnPmJbnkXx8GrP004mQ3TMDA03Ms5lGmPg51EgAAAA==";

type Look = Omit<ComponentProps<typeof Chevron>, "ref" | "children">;

export interface ChevronShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Zigzag stripes that march slowly upward, or stand still if you ask them to. */
export function ChevronShader({ ref, className, children, paused, ...look }: ChevronShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Chevron colorA="#1d2f4f" colorB="#f2b23e" count={7} balance={0.42} speed={0.12} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ChevronShader;
