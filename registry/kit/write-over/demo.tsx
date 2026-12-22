"use client";

import * as React from "react";

import { WriteOver, type WriteOverProps } from "@/components/ui/write-over";

const wait = (time: number) => new Promise((done) => setTimeout(done, time));

export default function WriteOverDemo(props: Partial<WriteOverProps>) {
  const tries = React.useRef(0);
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <article className="w-full max-w-lg">
        <img src="/art/meadow.webp" alt="" className="aspect-[2/1] w-full rounded-2xl object-cover" />
        <h2 className="mt-6 text-3xl leading-tight font-semibold tracking-tight">
          <WriteOver label="Name of the trip" defaultValue="A long weekend with no plan" onSave={() => wait(500) as Promise<void>} {...props} />
        </h2>
        <div className="mt-10 leading-relaxed text-muted-foreground">
          <WriteOver
            multiline
            label="About the trip"
            defaultValue="Bring boots, one good book and something to share for dinner. The house has no signal, and that is the point."
            onSave={async () => {
              await wait(500);
              // The first try fails on purpose, to show what that looks like.
              if (tries.current++ === 0) throw new Error("offline");
            }}
          />
        </div>
      </article>
    </div>
  );
}
