"use client";

import * as React from "react";

import { FineTune, type FineTuneProps } from "@/components/ui/fine-tune";

export default function FineTuneDemo(props: Partial<FineTuneProps>) {
  const [size, setSize] = React.useState(64);
  const [weight, setWeight] = React.useState(620);
  const [spacing, setSpacing] = React.useState(-3);
  const [lines, setLines] = React.useState(1.05);
  const [tilt, setTilt] = React.useState(-4);

  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,1fr)] content-center gap-8 p-5 sm:mx-auto sm:max-w-3xl sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-center sm:gap-12">
      <div className="grid h-80 place-items-start justify-items-center overflow-hidden pt-4 sm:h-110 sm:pt-10">
        {/* It hangs from a nail, so that is what it turns around. */}
        <div className="relative w-76 max-w-full origin-top pt-14 sm:w-88" style={{ rotate: `${tilt}deg` }}>
          <svg aria-hidden viewBox="0 0 100 26" className="absolute inset-x-[14%] top-0 h-14 w-[72%] overflow-visible" preserveAspectRatio="none">
            <path d="M2 26 L50 1 L98 26" fill="none" stroke="#a08b6c" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </svg>
          <span aria-hidden className="absolute top-0 left-1/2 size-2.5 -translate-1/2 rounded-full bg-neutral-500" />
          <div className="grid h-56 place-items-center whitespace-nowrap overflow-hidden rounded-md bg-[#f4e9d3] p-4 text-center text-[#8a2f1d] shadow-[0_18px_30px_-14px_rgb(0_0_0/.45)] ring-1 ring-black/5 sm:h-72">
            <p style={{ fontSize: size, fontWeight: weight, letterSpacing: `${spacing / 100}em`, lineHeight: lines }}>
              Back in
              <br />
              ten
            </p>
          </div>
        </div>
      </div>
      <div className="grid gap-2">
        <h2 className="mb-2 text-lg font-semibold tracking-tight">A sign for the door</h2>
        <FineTune label="Size" unit="px" min={12} max={96} value={size} onValueChange={setSize} {...props} />
        <FineTune label="Weight" min={200} max={900} step={10} value={weight} onValueChange={setWeight} />
        <FineTune label="Spacing" unit="%" min={-12} max={40} value={spacing} onValueChange={setSpacing} />
        <FineTune label="Lines" min={0.7} max={2} step={0.01} value={lines} onValueChange={setLines} />
        <FineTune label="Tilt" unit="°" min={-30} max={30} step={0.5} value={tilt} onValueChange={setTilt} />
        <p className="mt-2 text-sm text-muted-foreground">Drag sideways. Further away from the field, it turns finer. Or click and write, 96/2 works too.</p>
      </div>
    </div>
  );
}
