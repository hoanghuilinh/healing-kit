"use client";

import type { ComponentProps } from "react";
import { FilmGrain, SolidColor, Star } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAAAQBgCdASoYABIAPpE2l0gloqIhMBgMALASCWwAsR80MB7gIsA3g8iKgvLTRkYSSbndW3L2Dbx0FwAA/vQrXaiCZP7VJ5D9s8qofU21Qz6F7dBUKHQL87zzj0b3WRIP7CvSOKsbwOobNcQwSz/jSxfIt5vmzknnpZfz6dMB65OldPDRD52CmCynPhS6+cZ8heOKaQCL2VyzF3x23ydVnXkh8QrLOTeaWqzvDcoAAAA=";

type Look = Omit<ComponentProps<typeof Star>, "ref" | "children">;

export interface StarShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Three points to twelve, fat or thin. Ten fat ones make a price tag. */
export function StarShader({ ref, className, children, paused, ...look }: StarShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#23395b" />
          <Star color="#ffc857" radius={0.44} sides={5} innerRatio={0.48} rotation={12} {...look} />
          <FilmGrain strength={0.3} />
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default StarShader;
