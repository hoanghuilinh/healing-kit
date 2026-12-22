"use client";

import * as React from "react";

import { StepProgress, type StepProgressProps } from "@/components/ui/step-progress";

const steps = ["Your pot", "Glaze", "Delivery", "Payment"];
const asks = [
  ["Which shape do you want?", "Pick from bowl, vase or lidded jar."],
  ["Choose a glaze", "Ash gray is in the kiln this week. Celadon takes ten days longer."],
  ["Where should it go?", "We pack in straw and send on Tuesdays."],
  ["How would you like to pay?", "Half now, half when it leaves the kiln."],
  ["Your order is in", "We will write when it goes into the kiln."],
];

export default function StepProgressDemo(props: Partial<StepProgressProps>) {
  const [at, setAt] = React.useState(1);
  const [title, text] = asks[at];
  return (
    <div className="flex min-h-svh items-center justify-center p-5">
      <div className="w-full max-w-2xl">
        <StepProgress steps={steps} current={at} onSelect={setAt} {...props} />
        <div key={at} className="mt-10 transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-x-3 starting:opacity-0">
          <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
          <p className="mt-2 text-muted-foreground">{text}</p>
        </div>
        <div className="mt-8 flex gap-2">
          <button type="button" onClick={() => setAt((n) => (n + 1) % asks.length)} className="h-11 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {at === steps.length ? "Order another" : "Continue"}
          </button>
          {at > 0 && at < steps.length && (
            <button type="button" onClick={() => setAt(at - 1)} className="h-11 rounded-full px-5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
              Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
