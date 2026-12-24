"use client";

import type { ComponentProps } from "react";
import { CustomShader, type CustomShaderProps, type ShaderDefinition, type Text } from "shaders/react";
import { blur, defineShader, p, text, wgsl } from "shaders/std";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRoIAAABXRUJQVlA4IHYAAADwAwCdASoYABIAPrVMn0mnJKKhMAgA4BaJZQC90CHgAZpYGo84ef3YAP74SU99L3n7gNG20KOmj8n8/HvzzBqHvYP/Yp6F8D+BiRdN73VFYdBXO8Daht0pkH73c/cnScthPA//eN7jri1VpZRQK6sjD4EQgAAA";

// Adapted from GlowTitle, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
// `text` draws the words, and `blur` takes that drawing and softens it. Both can be read like any picture.
const title = text(p("label"), { font: "700 Inter, system-ui, sans-serif", size: 0.22 });

const glowTitle = defineShader({
  name: "GlowTitle",
  props: {
    label: { default: "Tonight", description: "What it says. A new line is \\n", ui: { type: "text", label: "Text", group: "Text" } },
    color: { default: "#ff3d9a", description: "Color of the light", ui: { type: "color", label: "Light", group: "Color" } },
    tube: { default: "#ff3d9a", description: "Color of the letters. A real tube is nearly white", ui: { type: "color", label: "Letters", group: "Color" } },
    glow: { default: 24, description: "How far the light spreads", ui: { type: "range", min: 0, max: 80, step: 1, label: "Glow", group: "Color" } },
  },
  inputs: { title, halo: blur(title, { radius: p("glow") }) },
  paint: wgsl`
    let core = title(uv).a;
    let soft = halo(uv).a;
    return vec4f(color.rgb * soft * 2.0 + tube.rgb * core, clamp(core + soft, 0.0, 1.0));
  `,
});

/** The props of the shader above. Add one up there and it is here too. */
type Settings = typeof glowTitle extends ShaderDefinition<infer Props> ? Props : never;
type Look = Omit<CustomShaderProps<Settings>, "src"> &
  Pick<ComponentProps<typeof Text>, "fontFamily" | "fontWeight" | "italic" | "textTransform" | "fontSize" | "letterSpacing" | "lineHeight" | "textAlign" | "width" | "origin" | "center" | "rotation">;

/** The shader by itself, to stack with other layers from shaders/react. */
export function GlowTitle(props: Look) {
  return <CustomShader src={glowTitle} {...props} />;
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
