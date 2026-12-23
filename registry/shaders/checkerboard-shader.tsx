"use client";

import type { ComponentProps } from "react";
import { Checkerboard } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRmABAABXRUJQVlA4IFQBAACwCQCdASoYABIAPpFCm0olo6IhqAgAsBIJQBOmZIHs9AH//xJ7cAPYA/gH+A6u/q/z1AMcFLZ/w/27+zv5k/xgY97aZCzAjGEvV7Ke8pQMb1h+FlRjgAD+teYn0YxRnryMdC9GIZXacMG/npYCltj6nveTpHw+aQPLId8k9Sf+DXNQfb2TCgxer7d/8JL0R9AvqzpeaFhv8oWDXC0q2LgieVTppGOndJvWdZUEXxW+nxYz/8mfJa1m02TfxR3P//54yETmAcs4wgeOKGuab2hsvTx72jkGG9tXFRv6pWzPJGRfWVeadUiAVvYdb1ylp+ZPihpdclO6H3eX/rXR2ep22na4x9DpKvTxBf2hMDPlm7/8Bfm36p+8LNYfKtfyIS+pufHvu8Pe8dMBiLnzF5ClFm8w/s4BnMD/+ERn/Az+B/kQtVo6rCdGptJ/Wrs1S23V4AAA";

type Look = Omit<ComponentProps<typeof Checkerboard>, "ref" | "children">;

export interface CheckerboardShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Two colors, taking turns. From kitchen floor to racing flag, depending on the colors. */
export function CheckerboardShader({ ref, className, children, paused, ...look }: CheckerboardShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Checkerboard colorA="#f6ead3" colorB="#2f6f63" cells={8} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default CheckerboardShader;
