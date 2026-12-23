"use client";

import { AnyTimeButMonday, type AnyTimeButMondayProps } from "@/components/ui/any-time-but-monday";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((label) => ({ id: label.slice(0, 3), label }));

const PEOPLE = [
  {
    name: "Jonas",
    free: [
      { day: "Tue", from: 9, to: 12 },
      { day: "Wed", from: 13, to: 17 },
      { day: "Thu", from: 11, to: 16.5 },
      { day: "Fri", from: 9, to: 11 },
    ],
  },
  {
    name: "Mika",
    free: [
      { day: "Mon", from: 16, to: 18 },
      { day: "Tue", from: 10, to: 15 },
      { day: "Wed", from: 9, to: 11.5 },
      { day: "Thu", from: 13, to: 18 },
      { day: "Fri", from: 14, to: 18 },
    ],
  },
  {
    name: "Lucia",
    free: [
      { day: "Tue", from: 9, to: 11.5 },
      { day: "Tue", from: 14, to: 17 },
      { day: "Wed", from: 14, to: 18 },
      { day: "Thu", from: 9, to: 16 },
      { day: "Fri", from: 13, to: 16 },
    ],
  },
  {
    name: "Sam",
    free: [
      { day: "Tue", from: 10.5, to: 13 },
      { day: "Wed", from: 9, to: 15.5 },
      { day: "Thu", from: 14, to: 17 },
      { day: "Fri", from: 9, to: 15 },
    ],
  },
];

const MINE = [
  { day: "Tue", from: 9, to: 12.5 },
  { day: "Wed", from: 10, to: 12 },
  { day: "Fri", from: 13, to: 16.5 },
];

export default function AnyTimeButMondayDemo(props: Partial<AnyTimeButMondayProps>) {
  return (
    <div className="grid min-h-svh content-center bg-background p-5 sm:p-8">
      <h2 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">When can all five of us meet?</h2>
      <AnyTimeButMonday aria-label="Next week" days={DAYS} people={PEOPLE} defaultValue={MINE} {...props} />
    </div>
  );
}
