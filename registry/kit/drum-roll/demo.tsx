"use client";

import * as React from "react";

import { DrumRoll, type DrumRollProps } from "@/components/ui/drum-roll";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const YEARS = Array.from({ length: 107 }, (_, i) => String(1920 + i));
const PHASES = ["under a new moon", "under a thin young moon", "under a half moon", "under a moon that was nearly full", "under a full moon", "under a moon just past full", "under a half moon", "under the last sliver of the moon"];

/** From 0 to 1: how far the moon is on its way from new to new. */
const moon = (date: Date) => ((((date.getTime() / 864e5 - 10962.76) / 29.530589) % 1) + 1) % 1;

export default function DrumRollDemo(props: Partial<DrumRollProps>) {
  const [born, setBorn] = React.useState([6, 19, 69]);
  const days = new Date(Date.UTC(1920 + born[2], born[0] + 1, 0)).getUTCDate();
  const day = Math.min(born[1], days - 1);
  const date = new Date(Date.UTC(1920 + born[2], born[0], day + 1, 20));
  const phase = moon(date);
  // The bright side is on the right while the moon grows, and on the left while it shrinks.
  const grows = phase < 0.5;
  const bulge = Math.cos(phase * 2 * Math.PI) * 40;

  return (
    <div className="grid min-h-svh place-items-center p-6">
      <div className="flex w-full max-w-2xl flex-col items-center text-center">
        <svg aria-hidden viewBox="-44 -44 88 88" className="size-24">
          <circle r={40} className="fill-foreground/10" />
          <path d={`M0-40A40 40 0 0 ${grows ? 1 : 0} 0 40A${Math.abs(bulge).toFixed(1)} 40 0 0 ${(bulge > 0) === grows ? 0 : 1} 0-40`} className="fill-[#e9b44c] dark:fill-[#f6d58b]" />
        </svg>
        <h2 className="mt-5 text-xl font-semibold tracking-tight">When were you born?</h2>
        <DrumRoll
          label="Date of birth"
          className="my-5 max-sm:text-[calc(var(--row)*0.42)]"
          wheels={[
            { name: "Month", options: MONTHS, share: 1.7 },
            { name: "Day", options: Array.from({ length: days }, (_, i) => String(i + 1)), share: 0.8 },
            { name: "Year", options: YEARS },
          ]}
          value={[born[0], day, born[2]]}
          onValueChange={setBorn}
          {...props}
        />
        <p aria-live="polite" className="text-lg text-balance text-muted-foreground">
          That was a {date.toLocaleDateString("en", { weekday: "long", timeZone: "UTC" })}, {PHASES[Math.round(phase * 8) % 8]}.
        </p>
      </div>
    </div>
  );
}
