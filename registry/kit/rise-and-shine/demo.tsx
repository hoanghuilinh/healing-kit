"use client";

import * as React from "react";

import { RiseAndShine, type RiseAndShineProps } from "@/components/ui/rise-and-shine";

/** Stands in for a slow connection: how far it is, and when. */
const loads = [
  [350, 0.18],
  [800, 0.36],
  [1500, 0.62],
  [2100, 0.8],
  [2700, 1],
];

export default function RiseAndShineDemo(props: Partial<RiseAndShineProps>) {
  const [round, setRound] = React.useState(0);
  const [progress, setProgress] = React.useState(0);
  React.useEffect(() => {
    const steps = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? [[0, 0.5], [2400, 1]] : loads;
    const timers = steps.map(([at, part]) => setTimeout(() => setProgress(part), at));
    return () => timers.forEach(clearTimeout);
  }, [round]);
  return (
    <RiseAndShine progress={progress} {...props}>
      <main className="relative isolate flex min-h-svh flex-col gap-[9svh] bg-[#f3c9a4] p-6 text-[#13232c] sm:p-10">
        <img src="/art/tide.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover object-[64%_50%]" />
        <p className="text-lg font-semibold">The Boathouse</p>
        <div className="max-w-xl">
          <h2 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">Breakfast is until eleven.</h2>
          <p className="mt-4 max-w-64 text-lg text-pretty sm:max-w-sm">Nine rooms over the water, and nowhere to be before noon.</p>
          <button
            type="button"
            onClick={() => {
              setProgress(0);
              setRound(round + 1);
            }}
            className="mt-6 h-11 rounded-full bg-[#13232c] px-5 font-medium text-white outline-none hover:bg-[#22363f] focus-visible:ring-3 focus-visible:ring-[#13232c]/40"
          >
            Load it again
          </button>
        </div>
      </main>
    </RiseAndShine>
  );
}
