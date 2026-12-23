"use client";

import * as React from "react";
import { Dither, WebcamTexture } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRtoAAABXRUJQVlA4IM4AAABQBQCdASoYABIAPpFCm0olo6IhqAgAsBIJZwDGg2gDZhjrAanpi9QCL8CafFCFiBZfVQAA+OXjq+E6zjcZ8Wu7zDPpB1CO0OqZVDzKvBX7VlgMOOErtrh6l3Z1Pu5/EYskavpE+YMb7KrOBjI6bCLLC91BJ7+6nGJDHS0/bjdaTh1rnPFVJAQh6S7HQEQ1vHS7HjcIS2F0RHXOxW9KVh8JqZxYLLm4l3bEbXaV9WzUTkQP7nWg0VO7gR6EmMooQqWys88WqjuP/F6lgAAAAA==";

type Look = Omit<React.ComponentProps<typeof WebcamTexture>, "ref" | "children">;

export interface WebcamTextureShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** The visitor's camera as a layer, once they have said yes. Here it comes out in two colors of dots. */
export function WebcamTextureShader({ ref, className, children, paused, ...look }: WebcamTextureShaderProps) {
  const [camera, setCamera] = React.useState<"off" | "asking" | "on" | "blocked">("off");
  const button = "h-10 rounded-full bg-white px-5 text-sm font-medium text-black outline-none hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:opacity-60";

  // The browser asks for permission here, after a press, and not when the page opens.
  const turnOn = async () => {
    setCamera("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      for (const track of stream.getTracks()) track.stop();
      setCamera("on");
    } catch {
      setCamera("blocked");
    }
  };

  return (
    <ShaderStage
      ref={ref}
      className={cn("bg-[#17110f]", className)}
      paused={paused}
      poster={poster}
      layers={
        camera === "on" && (
          <>
            <WebcamTexture {...look} />
            <Dither pattern="bayer4" pixelSize={3} threshold={0.52} colorA="#26324f" colorB="#ffe1b8" />
          </>
        )
      }
    >
      {camera === "on" ? (
        <button type="button" onClick={() => setCamera("off")} className={cn(button, "absolute right-4 bottom-4")}>
          Turn off the camera
        </button>
      ) : (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 p-6 text-center">
          <button type="button" onClick={turnOn} disabled={camera === "asking"} className={button}>
            Turn on the camera
          </button>
          <p role="status" className="max-w-64 text-sm text-white">
            {camera === "blocked" ? "The browser said no. Allow the camera in the address bar, then try again." : "The picture never leaves this browser."}
          </p>
        </div>
      )}
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default WebcamTextureShader;
