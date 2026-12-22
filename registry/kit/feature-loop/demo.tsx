"use client";

import * as React from "react";
import { CheckIcon } from "@healing-icons/react";

import { FeatureLoop, type FeatureLoopProps } from "@/components/ui/feature-loop";

function Scene({ art, children }: { art: string; children: React.ReactNode }) {
  return (
    <div className="relative grid h-full min-h-88 place-items-center p-5 md:min-h-120">
      <img src={art} alt="" className="absolute inset-0 size-full object-cover" />
      <div className="relative w-full max-w-xs rounded-2xl bg-background p-5 text-sm text-foreground shadow-xl">{children}</div>
    </div>
  );
}

const bills = [
  ["Electricity", "Mai paid", "€42"],
  ["Internet", "You paid", "€28"],
  ["Olive oil, the good one", "Jonas paid", "€11"],
];
const chores = [
  ["Bins out", "Jonas", "Tonight"],
  ["Water the lemon tree", "Mai", "Friday"],
  ["Bathroom", "You", "Sunday"],
];

const items = [
  {
    title: "Bills split themselves",
    text: "Take a photo of the receipt. Everyone sees their share, and nobody has to ask for it.",
    content: (
      <Scene art="/art/silk.webp">
        <p className="font-semibold">May so far</p>
        <ul className="mt-2 divide-y">
          {bills.map(([what, who, sum]) => (
            <li key={what} className="flex items-center justify-between gap-3 py-2.5">
              <span>
                <span className="block font-medium">{what}</span>
                <span className="block text-muted-foreground">{who}</span>
              </span>
              {sum}
            </li>
          ))}
        </ul>
        <p className="mt-2 rounded-xl bg-muted px-3 py-2.5 font-medium">Jonas owes Mai €15 and you €1</p>
      </Scene>
    ),
  },
  {
    title: "Chores take turns",
    text: "Set it once. The list moves around the house, and skips whoever is away.",
    content: (
      <Scene art="/art/petals.webp">
        <p className="font-semibold">This week</p>
        <ul className="mt-2 divide-y">
          {chores.map(([what, who, when]) => (
            <li key={what} className="flex items-center justify-between gap-3 py-2.5">
              <span>
                <span className="block font-medium">{what}</span>
                <span className="block text-muted-foreground">{who}</span>
              </span>
              <span className="text-muted-foreground">{when}</span>
            </li>
          ))}
        </ul>
      </Scene>
    ),
  },
  {
    title: "One list for the shop",
    text: "Add milk from the sofa. Whoever is near the shop gets it, and it is crossed off for all.",
    content: (
      <Scene art="/art/stones.webp">
        <p className="font-semibold">Jonas is at the shop</p>
        <ul className="mt-3 grid gap-3">
          {["Milk", "Lemons", "Bin bags", "Something sweet"].map((what, i) => (
            <li key={what} className="flex items-center gap-3">
              <span className={`grid size-5 place-items-center rounded-md border ${i < 2 ? "border-primary bg-primary text-primary-foreground" : ""}`}>{i < 2 && <CheckIcon size={13} />}</span>
              <span className={i < 2 ? "text-muted-foreground line-through" : "font-medium"}>{what}</span>
            </li>
          ))}
        </ul>
      </Scene>
    ),
  },
];

export default function FeatureLoopDemo(props: Partial<FeatureLoopProps>) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-10 md:py-16">
      <FeatureLoop title="Share a flat, stay friends" text="The small things that turn into big talks, taken care of." items={items} {...props} />
    </div>
  );
}
