"use client";

import { CoverForMe, type CoverForMeProps } from "@/components/ui/cover-for-me";

const NEEDS = [
  { from: 7, to: 9, count: 2 },
  { from: 9, to: 14, count: 3 },
  { from: 14, to: 18, count: 2 },
];

const PEOPLE = [
  { id: "ines", name: "Ines", from: 7, to: 13, hours: 28 },
  { id: "lena", name: "Lena", from: 7, to: 12, hours: 21 },
  { id: "theo", name: "Theo", from: 9, to: 15, out: "Out sick" },
  { id: "omar", name: "Omar", from: 12, to: 18, hours: 32 },
  { id: "priya", name: "Priya", from: 13, to: 18, hours: 24 },
  { id: "nora", name: "Nora", hours: 16 },
];

/** Stands in for a message to somebody's phone. Nora has plans today. */
const ask = (who: { id: string }) => new Promise<boolean>((answer) => setTimeout(() => answer(who.id !== "nora"), 1100));

export default function CoverForMeDemo(props: Partial<CoverForMeProps>) {
  return (
    <div className="min-h-svh bg-background p-5 sm:p-8 sm:pt-[11svh]">
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Saturday at the bakery</h2>
      <CoverForMe aria-label="Shifts on Saturday" className="mt-5 sm:mt-6" defaultPeople={PEOPLE} needs={NEEDS} onAsk={ask} {...props} />
    </div>
  );
}
