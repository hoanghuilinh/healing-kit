"use client";

import { CustomShader, type CustomShaderProps } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAACwAwCdASoYABIAPrVMoEsnJCMhsBgIAOAWiWUAs4AVRJi7SBAUAAD+8NGY9FGLf6Hjfblb0vTDKS6XIZVft+CKdvNiCREBMQvH0XQglm4LlzIj9v8wAA==";

/** The props of the shader above. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function ClickRipples(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface ClickRipplesShaderProps extends Omit<Look, "children">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Press anywhere and a ring opens from there. Eight at once, so a drumroll works too. */
export function ClickRipplesShader({ ref, className, children, paused, ...look }: ClickRipplesShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#f3e2cb]", className)}
      paused={paused}
      poster={poster}
      layers={
        <ClickRipples color="#d8432c" width={0.012} fill={0.4} speed={0.25} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default ClickRipplesShader;
