"use client";

import type { ComponentProps } from "react";
import { Form3D, ImageTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

const photo = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/silk.webp";

type Look = Omit<ComponentProps<typeof Form3D>, "ref" | "children">;

export interface Form3DShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
}

/** Wraps the picture around a twisting ribbon, a ring, a box or a ball, with light on it. */
export function Form3DShader({ ref, className, children, paused, src = photo, alt, ...look }: Form3DShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#1b0f14]", className)}
      paused={paused}
      poster={src}
      alt={alt}
      layers={
        <>
          <ImageTexture url={src} objectFit="cover" />
          <Form3D
            shape3d={{ type: "ribbon", angle: 18, twist: 46, width: 58, thickness: 12, seed: 0 }}
            zoom={62}
            glossiness={60}
            lighting={64}
            speed={0.6}
            uvMode="mirror"
            {...look}
          />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default Form3DShader;
