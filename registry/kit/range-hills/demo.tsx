"use client";

import { RangeHills, type RangeHillsProps } from "@/components/ui/range-hills";

// Two crowds of prices: simple rooms around 80, larger flats around 190.
const wave = (i: number) => Math.sin(i * 12.9898) * 0.5 + Math.sin(i * 4.1414) * 0.3 + Math.sin(i * 7.233) * 0.2;
const prices = Array.from({ length: 236 }, (_, i) => Math.round(Math.min(320, Math.max(28, i % 5 < 3 ? 86 + wave(i) * 52 : 196 + wave(i) * 110))));

export default function RangeHillsDemo(props: Partial<RangeHillsProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-5">
      <RangeHills values={prices} min={20} max={320} step={5} defaultValue={[60, 180]} label="Price a night" noun={["place", "places"]} format={(value) => `€${value}`} className="max-w-sm" {...props} />
    </div>
  );
}
