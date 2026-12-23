"use client";

import * as React from "react";
import { CRTScreen, HTMLInCanvas, Shader } from "shaders/react";

import { cn } from "@/lib/utils";

type Look = Omit<React.ComponentProps<typeof HTMLInCanvas>, "ref" | "children">;

export interface HTMLInCanvasShaderProps extends Look, Pick<React.ComponentProps<"div">, "ref" | "className" | "children"> {}

/** Real buttons and text under a shader, and they still work. Where the browser cannot do that yet, they show as plain HTML. */
export function HTMLInCanvasShader({ ref, className, children, ...look }: HTMLInCanvasShaderProps) {
  return (
    <div ref={ref} className={cn("relative isolate overflow-hidden bg-[#17110f]", className)}>
      <Shader disableTelemetry colorSpace="srgb" className="size-full">
        <HTMLInCanvas {...look}>
          {children}
        </HTMLInCanvas>
        <CRTScreen
          pixelSize={160}
          scanlineFrequency={300}
          scanlineIntensity={0.25}
          colorShift={1.2}
          vignetteIntensity={0.5}
        />
      </Shader>
    </div>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default HTMLInCanvasShader;
