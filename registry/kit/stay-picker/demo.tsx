"use client";

import * as React from "react";

import { StayPicker, type StayRange, type StayPickerProps } from "@/components/ui/stay-picker";

const price = (day: Date) => ([5, 6].includes(day.getDay()) ? 128 : 94) + (day.getMonth() === 5 ? 16 : 0);
const taken = (day: Date) => day.getMonth() === 4 && [18, 19, 20].includes(day.getDate());

export default function StayPickerDemo(props: Partial<StayPickerProps>) {
  const [stay, setStay] = React.useState<StayRange | null>({ from: new Date(2027, 4, 6), to: new Date(2027, 4, 11) });
  let total = 0;
  if (stay) for (const day = new Date(stay.from); day < stay.to; day.setDate(day.getDate() + 1)) total += price(day);

  return (
    <div className="flex min-h-svh items-center justify-center p-5">
      <div className="w-full max-w-3xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Cabin by the lake</h2>
            <p className="mt-1 text-sm text-muted-foreground">Draw your stay across the days.</p>
          </div>
          <p className="text-right text-2xl font-semibold tracking-tight">{stay ? `€${total.toLocaleString("en-US")}` : "€0"}</p>
        </div>
        <StayPicker value={stay} onChange={setStay} blocked={taken} note={(day) => `€${price(day)}`} {...props} />
      </div>
    </div>
  );
}
