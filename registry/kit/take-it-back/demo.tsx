"use client";

import * as React from "react";

import { TakeItBack, type TakeItBackProps } from "@/components/ui/take-it-back";

export default function TakeItBackDemo(props: Partial<TakeItBackProps>) {
  const [round, setRound] = React.useState(0);
  const [gone, setGone] = React.useState(false);

  return (
    <div className="grid min-h-svh place-items-center bg-secondary/50 p-4 sm:p-8">
      <div className="w-full max-w-lg rounded-[1.75rem] bg-card p-5 text-card-foreground shadow-xl ring-1 shadow-foreground/5 ring-foreground/5 sm:p-7">
        <p className="text-sm text-muted-foreground">To everyone at Mill Street, 46 people</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight">Who took the last slice?</h2>
        <p className="mt-3 leading-relaxed text-pretty">
          It had my name on it. It was in a box, and the box had my name on it too. I am not angry. I would just like to know whether it was as good as it looked.
        </p>
        <p className="mt-3">Tomas</p>
        <div className="mt-7 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <TakeItBack key={round} onSend={() => setGone(true)} {...props}>
            Send to everyone
          </TakeItBack>
          {gone && (
            <button
              type="button"
              onClick={() => {
                setRound(round + 1);
                setGone(false);
              }}
              className="h-11 rounded-full px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              Start over
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
