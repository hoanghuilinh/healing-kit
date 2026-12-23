import { FilmGrain, FlowingGradient, Vignette } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

export default function ShaderStageDemo(props: Partial<ShaderStageProps>) {
  return (
    <ShaderStage
      className="grid h-svh min-h-96 place-items-center bg-[#2a1040] text-white"
      layers={
        <>
          <FlowingGradient colorA="#2a1040" colorB="#7a2f6b" colorC="#f0764a" colorD="#ffd9a0" speed={0.8} />
          <FilmGrain strength={0.25} />
          <Vignette intensity={0.6} radius={0.7} />
        </>
      }
      {...props}
    >
      <p className="px-6 text-center text-5xl font-medium tracking-tight text-balance">Three layers, one canvas</p>
    </ShaderStage>
  );
}
