"use client";

import * as React from "react";

import { FairSlice, type FairSliceProps } from "@/components/ui/fair-slice";

const start = [
  { label: "The room", value: 950 },
  { label: "Eating", value: 520 },
  { label: "Getting around", value: 180 },
  { label: "Put away", value: 400 },
  { label: "Whatever comes up", value: 350 },
];

export default function FairSliceDemo(props: Partial<FairSliceProps>) {
  const [slices, setSlices] = React.useState(start);
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-3xl flex-col justify-center gap-8 px-6 py-12">
      <div>
        <h2 className="text-3xl font-semibold tracking-tight">Plan for January</h2>
        <p className="mt-2 leading-7 text-muted-foreground">Pull a border to move money from one side to the other.</p>
      </div>
      <FairSlice slices={slices} onValuesChange={(values) => setSlices(slices.map((slice, i) => ({ ...slice, value: values[i] })))} label="To spend" format={(value) => `€${value.toLocaleString("en-US")}`} {...props} />
    </div>
  );
}
