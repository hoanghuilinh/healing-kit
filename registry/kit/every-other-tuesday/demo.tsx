"use client";

import { EveryOtherTuesday, type EveryOtherTuesdayProps } from "@/components/ui/every-other-tuesday";

export default function EveryOtherTuesdayDemo(props: Partial<EveryOtherTuesdayProps>) {
  return (
    <div className="grid min-h-svh content-center bg-background p-5 sm:p-8">
      <div className="mx-auto w-full max-w-4xl">
        <h2 className="text-lg font-medium text-muted-foreground">When do the bins go out?</h2>
        <EveryOtherTuesday name="bins" className="mt-2" defaultMonth="2027-01" defaultValue={{ start: "2027-01-05", unit: "week", every: 2, days: [2] }} {...props} />
      </div>
    </div>
  );
}
