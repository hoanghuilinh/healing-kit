"use client";

import * as React from "react";
import { MinusIcon, PlusIcon } from "@healing-icons/react";

import { NumberRoll, type NumberRollProps } from "@/components/ui/number-roll";

const plans = { Monthly: 1290, Yearly: 11880 };

export default function NumberRollDemo(props: Partial<NumberRollProps>) {
  const [plan, setPlan] = React.useState<keyof typeof plans>("Monthly");
  const [seats, setSeats] = React.useState(4);

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <div className="flex rounded-full bg-muted p-1">
        {Object.keys(plans).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={plan === name}
            onClick={() => setPlan(name as keyof typeof plans)}
            className="h-9 rounded-full px-5 text-sm font-medium text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
          >
            {name}
          </button>
        ))}
      </div>
      <div className="text-center">
        <NumberRoll
          className="text-6xl font-semibold tracking-tight md:text-8xl"
          value={plans[plan] * seats}
          format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          announce
          {...props}
        />
        <p className="mt-2 text-muted-foreground">{plan === "Monthly" ? "per month" : "per year"}, before tax</p>
      </div>
      <div className="flex items-center gap-4">
        <button type="button" aria-label="Remove a seat" onClick={() => setSeats(Math.max(1, seats - 1))} className="grid size-11 place-items-center rounded-full border hover:bg-muted">
          <MinusIcon size={20} />
        </button>
        <span className="w-20 text-center font-medium tabular-nums">{seats} {seats === 1 ? "seat" : "seats"}</span>
        <button type="button" aria-label="Add a seat" onClick={() => setSeats(seats + 1)} className="grid size-11 place-items-center rounded-full border hover:bg-muted">
          <PlusIcon size={20} />
        </button>
      </div>
    </div>
  );
}
