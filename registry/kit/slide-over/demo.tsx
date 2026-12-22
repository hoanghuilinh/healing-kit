"use client";

import * as React from "react";

import { SlideOver, type SlideOverProps } from "@/components/ui/slide-over";

export default function SlideOverDemo(props: Partial<SlideOverProps>) {
  const tries = React.useRef(0);
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <img src="/art/vase.webp" alt="A white vase with one stem" className="mb-5 aspect-[2/1] w-full rounded-3xl object-cover object-[50%_55%]" />
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold tracking-tight">Tall vase, second kiln</h2>
          <p className="text-xl tabular-nums">£64</p>
        </div>
        <SlideOver
          label="Slide to pay £64"
          failLabel="Card said no. Slide again."
          onConfirm={async () => {
            await new Promise((done) => setTimeout(done, 1300));
            // The first try fails here, so you can see what that looks like.
            if (++tries.current % 2 === 1) throw new Error();
          }}
          resetAfter={3500}
          {...props}
        />
      </div>
    </div>
  );
}
