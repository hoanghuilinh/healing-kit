"use client";

import type { ComponentProps } from "react";
import { ReactionDiffusion } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRpoBAABXRUJQVlA4II4BAABQCQCdASoYABIAPpFCm0olo6IhqAgAsBIJZgCdMoMYORV5/8R6/o37AZYB0uf/gKJb50H9L5Pvmj2Bv1X31UHg7qlWyMxKkzx0eBRxzuWfDdj8QADhW+wKLiCMWlHcY6WiqfPqXWC8qKRfdzs4unvR9695CIFrhRbyYrYzHIhLxO+RE0GTBB2d0b9+mn+09XpjBysY9SHMwi3nNpxA5OxkYO+2WSa0MAU9JquuxYp1jHRlxmaN3/JljGDP33fIe+x6M6UXcA6Nc0862ulCWXrEwPmYED2g4Ef8izsrD70pw0bHVgYu3Tu6oFxOGXGC+KlooURx4/MKvZ+W1g17zxpY4/fyesmJlKJlltfta8yW8j2QvQhS8vGqom351z9L2HSBIyh3jnZJ3TebRlmYvPjehP8HpV9VHv/rc2vwa3jP9/k8AVkffhfYtaLbEGchlUvGVHpe1mv9XErrjdpPxvVxwjYCz621UvHuL+N5NWaf2HVQH1l9BzQzJt4HL4g3UiCj+mehxmUUwNVKpAAAAA==";

type Look = Omit<ComponentProps<typeof ReactionDiffusion>, "ref" | "children">;

export interface ReactionDiffusionShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The chemistry behind zebra stripes and coral. It keeps growing, and grows faster where you draw. */
export function ReactionDiffusionShader({ ref, className, children, paused, ...look }: ReactionDiffusionShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0f3c42]", className)}
      paused={paused}
      warmup={4000}
      poster={poster}
      layers={
        <ReactionDiffusion
          preset="coral"
          colorA="transparent"
          colorC="#ff9a6b"
          colorB="#ffe8cf"
          featureSize={3.4}
          speed={12}
          relief={0.6}
          {...look}
        />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ReactionDiffusionShader;
