"use client";

import * as React from "react";
import { WindowIcon } from "@healing-icons/react";

import { QuietDial, type QuietDialProps } from "@/components/ui/quiet-dial";

const [good, fair, poor] = ["#0d9488", "#d97706", "#dc2626"];

export default function QuietDialDemo(props: Partial<QuietDialProps>) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-10 p-6">
      <div className="flex flex-wrap items-end justify-center gap-x-12 gap-y-10">
        <QuietDial label="Carbon dioxide" unit="ppm" min={400} max={2000} goal={1000} goalLabel="Limit" value={open ? 620 : 1430} zones={[{ upTo: 800, label: "Fresh", color: good }, { upTo: 1200, label: "Stuffy", color: fair }, { upTo: 2000, label: "Let some air in", color: poor }]} {...props} />
        <QuietDial label="Humidity" unit="%" value={open ? 48 : 63} zones={[{ upTo: 30, label: "Dry", color: fair }, { upTo: 60, label: "Easy to breathe", color: good }, { upTo: 100, label: "Damp", color: fair }]} className="w-40" />
        <QuietDial label="Temperature" unit="°C" min={10} max={35} value={open ? 21 : 25} zones={[{ upTo: 17, label: "Cold", color: fair }, { upTo: 24, label: "Comfortable", color: good }, { upTo: 35, label: "Warm", color: fair }]} className="w-40" />
      </div>
      <button type="button" onClick={() => setOpen(!open)} className="inline-flex h-11 items-center gap-2 rounded-full border px-5 font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
        <WindowIcon size={18} />
        {open ? "Close the window" : "Open a window"}
      </button>
    </div>
  );
}
