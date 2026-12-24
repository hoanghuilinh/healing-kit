"use client";

import type { ComponentProps } from "react";
import { CustomShader, type CustomShaderProps, type Text } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAADwAwCdASoYABIAPrVMn0mnJKMhMAgA4BaJZwDE2CHfUUPxv9DZ4KgAAP73dNx08qu9zn3PHeFqGAo1z0QQfKYUmsuFXWjGqCQY1FSq8Tt9GLxDQv3+l7DtzVd/FyAAAAA=";

/** The props of the shader above. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src"> &
  Pick<ComponentProps<typeof Text>, "fontFamily" | "fontWeight" | "italic" | "fontSize" | "letterSpacing" | "lineHeight" | "width" | "origin" | "center" | "rotation">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function LogoSwarm(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface LogoSwarmShaderProps extends Omit<Look, "children" | "label">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** What it says. A new line is \n. */
  label?: string;
}

/** Thirty thousand specks that know which letter they belong to. Push them around and they find their way back. */
export function LogoSwarmShader({ ref, className, children, paused, label = "Murmur", ...look }: LogoSwarmShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#0b1022]", className)}
      paused={paused}
      warmup={2500}
      poster={poster}
      layers={
        <LogoSwarm
          label={label}
          color="#ffb46b"
          brightness={1.6}
          pointSize={3.4}
          pushStrength={0.7}
          pushRadius={0.1}
          pull={5}
          {...look}
        />
      }
    >
      <span className="sr-only">{label}</span>
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default LogoSwarmShader;
