"use client";

import type { ComponentProps } from "react";
import { CustomShader, type CustomShaderProps, type Text } from "shaders/react";

import { LiveStage as ShaderStage, useLive } from "@/components/site/live";
import type { ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoIAAABXRUJQVlA4IHYAAADwAwCdASoYABIAPrVMn0mnJKKhMAgA4BaJZQC90CHgAZpYGo84ef3YAP74SU99L3n7gNG20KOmj8n8/HvzzBqHvYP/Yp6F8D+BiRdN73VFYdBXO8Daht0pkH73c/cnScthPA//eN7jri1VpZRQK6sjD4EQgAAA";

/** The props of the shader above. Add one up there and it is here too. */
type Settings = Record<string, unknown>;
type Look = Omit<CustomShaderProps<Settings>, "src"> &
  Pick<ComponentProps<typeof Text>, "fontFamily" | "fontWeight" | "italic" | "fontSize" | "letterSpacing" | "lineHeight" | "width" | "origin" | "center" | "rotation">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function GlowTitle(props: Look) {
  return <CustomShader src={useLive()} {...props} />;
}

export interface GlowTitleShaderProps extends Omit<Look, "children" | "label">, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** What it says. A new line is \n. */
  label?: string;
}

/** Any words, in any Google font, lit like a sign over a bar. The light spreads as far as you let it. */
export function GlowTitleShader({ ref, className, children, paused, label = "Tonight", ...look }: GlowTitleShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#120a1c]", className)}
      paused={paused}
      poster={poster}
      layers={
        <GlowTitle label={label} fontFamily="Pacifico" fontWeight={400} fontSize={0.28} tube="#ffd9ea" glow={50} {...look} />
      }
    >
      <span className="sr-only">{label}</span>
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default GlowTitleShader;
