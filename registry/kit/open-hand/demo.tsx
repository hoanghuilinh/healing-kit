"use client";

import * as React from "react";

import { OpenHand, type OpenHandProps } from "@/components/ui/open-hand";

const walks = [
  ["dunes", "The dunes", "7 km, sand all the way"],
  ["ridges", "Three ridges", "14 km, start early"],
  ["tide", "Low tide", "5 km, check the clock"],
  ["meadow", "Moth meadow", "3 km, after dark"],
  ["stones", "Stone river", "9 km, wet feet"],
];

export default function OpenHandDemo(props: Partial<OpenHandProps>) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const walk = walks.find(([id]) => id === picked);
  return (
    <div className="flex min-h-svh flex-col items-center justify-center overflow-clip p-6">
      <div className="text-center">
        <h2 className="text-3xl font-semibold tracking-tight">{walk ? walk[1] : "Pick a walk"}</h2>
        <p className="mt-2 leading-7 text-muted-foreground">{walk ? walk[2] : "Any card. They all end at the same café."}</p>
      </div>
      <OpenHand
        label="Walks for Sunday"
        onPick={setPicked}
        cards={walks.map(([id, name]) => ({
          id,
          label: name,
          face: (
            <>
              <img src={`/art/${id}.webp`} alt="" draggable={false} className="size-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent p-[8%] pt-[30%] text-left text-[calc(var(--card)*0.09)] leading-tight font-semibold text-white">{name}</span>
            </>
          ),
        }))}
        {...props}
      />
    </div>
  );
}
