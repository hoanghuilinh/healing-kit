"use client";

import { GiveAndTake, type GiveAndTakeProps } from "@/components/ui/give-and-take";

const PARTS = [
  { id: "rent", label: "Rent" },
  { id: "food", label: "Food" },
  { id: "savings", label: "Savings" },
  { id: "travel", label: "Travel" },
  { id: "fun", label: "Fun" },
];

export default function GiveAndTakeDemo(props: Partial<GiveAndTakeProps>) {
  return (
    <div className="grid min-h-svh content-center bg-background p-5 sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">$6,400 a month, and where it goes</h2>
      <GiveAndTake aria-label="Monthly budget" className="mt-6" parts={PARTS} defaultValue={[38, 22, 20, 12, 8]} defaultHeld={["rent"]} total={6400} {...props} />
    </div>
  );
}
