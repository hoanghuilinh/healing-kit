"use client";

import type { ComponentProps } from "react";
import { Circle, Flower, Repeater, SolidColor } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRk4BAABXRUJQVlA4IEIBAABQBwCdASoYABIAPpFCm0olo6IhqAgAsBIJZgCdMt1uzRhbcJGASoHs41AAumpNYYZTK93+oy/+iAU6TXFhCsucwLCwAP7rWGHonPtK/niunGv7kW64TbAIENtLdzmrxq+GrOwGX6UFw+FoKtAdMsTr4mCfDNPLiWWgiMCO2jHXCUHWE6NiufNFnMsR5xYztr/9bGA9b0KNPk5j1n82QlfU7FUyyCVJETa197axf9eiV3OnfmJgJegN08UQWq9fwTo8L9H5VIvLLWTnaxB8lOWT9RmtW0yUmSb7QaD4OBa7kDNZiaicTPAMHJ99lt1h4efk8OStt6Kw9y3lNXzGIAUqbf+za1q1kDNws0k03fPxAcr+0jrIhFDOQklSNvmVCmj9kqlbniev0RcwKC9ZdbxwUSmevbADbSXBFFZJ4IMDaAAA";

type Look = Omit<ComponentProps<typeof Repeater>, "ref" | "children">;

export interface RepeaterShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Draw one thing, get a wallpaper. Repeats it in a grid, a ring or a line, each copy a little different. */
export function RepeaterShader({ ref, className, children, paused, ...look }: RepeaterShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <>
          <SolidColor color="#f3e4c9" />
          <Repeater
            mode="grid"
            cropLeft={0.36}
            cropRight={0.36}
            cropTop={0.32}
            cropBottom={0.32}
            columns={7}
            rows={5}
            gapX={0.02}
            gapY={0.02}
            stagger={0.5}
            instanceRotation={16}
            jitterRotation={0.4}
            jitterScale={0.16}
            {...look}
          >
            <Flower color="#d8432b" radius={0.16} sides={7} innerRatio={0.5} />
            <Circle color="#f9c65d" radius={0.09} />
          </Repeater>
        </>
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default RepeaterShader;
