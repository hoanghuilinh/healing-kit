"use client";

import * as React from "react";

import { SignedHere, type SignedHereProps } from "@/components/ui/signed-here";

export default function SignedHereDemo(props: Partial<SignedHereProps>) {
  const [svg, setSvg] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  return (
    <div className="flex min-h-svh items-center justify-center p-5">
      <div className="w-full max-w-lg">
        <h2 className="text-2xl font-semibold tracking-tight">Loan of one ladder</h2>
        <p className="mt-2 leading-6 text-muted-foreground">You may keep it until the roof is done. It comes back clean, and with the same number of steps.</p>
        <SignedHere
          className="mt-6"
          onValueChange={(next) => {
            setSvg(next);
            setDone(false);
          }}
          {...props}
        />
        <div className="mt-4 flex items-center gap-4">
          <button type="button" aria-disabled={!svg} onClick={() => setDone(!!svg)} className="h-11 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring aria-disabled:bg-secondary aria-disabled:text-secondary-foreground">
            Take the ladder
          </button>
          <p role="status" className="text-sm text-muted-foreground">
            {done ? "Signed. It is by the shed." : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
