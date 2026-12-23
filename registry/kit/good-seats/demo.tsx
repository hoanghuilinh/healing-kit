"use client";

import * as React from "react";

import { GoodSeats, type GoodSeatsChoice, type GoodSeatsProps } from "@/components/ui/good-seats";

const hall = [
  { name: "A", plan: "oxx ooxxooxx oox" },
  { name: "B", plan: "xxoo xxxxooxx xxoo" },
  { name: "C", plan: "ooxx oxxxxxoo ooox" },
  { name: "D", plan: "ooxxo xxxxooxo xxooo" },
  { name: "E", plan: "oooxx ooxxxxoo oxxoo" },
  { name: "F", plan: "xooox xxooooxx oooxx" },
  { name: "G", plan: "ooxxoo ooxxoooo xooooo" },
  { name: "H", plan: "oooxxo ooooooxx ooxxoo" },
  { name: "J", plan: "ooooxx xoooooox oooooo" },
  { name: "K", plan: "oooooo ooxxoooo ooooxx" },
  { name: "L", plan: "ooooooo oooooooo ooooooo" },
  { name: "M", plan: "xxooooo ooooxxoo ooooooo" },
];

export default function GoodSeatsDemo(props: Partial<GoodSeatsProps>) {
  const [taken, setTaken] = React.useState<GoodSeatsChoice>();
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-5 md:p-10">
      <div className="w-full max-w-5xl">
        <h2 className="text-2xl font-semibold tracking-tight text-balance">The Keeper of the Tide</h2>
        <p role="status" className="mt-1 mb-6 text-muted-foreground">
          {taken ? `Row ${taken.row} is yours. Come at seven, the doors close when the sea starts.` : "Friday, June 11, 19:30"}
        </p>
        <GoodSeats
          hall={hall}
          zones={[
            { name: "Front", price: 64, rows: ["A", "B", "C", "D"] },
            { name: "Middle", price: 48, rows: ["E", "F", "G", "H"] },
            { name: "Back", price: 29, rows: ["J", "K", "L", "M"] },
          ]}
          scene="/art/tide.webp"
          onChoose={setTaken}
          {...props}
        />
      </div>
    </div>
  );
}
