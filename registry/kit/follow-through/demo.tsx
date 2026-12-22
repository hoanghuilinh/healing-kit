"use client";

import * as React from "react";

import { FollowThrough, type FollowThroughProps } from "@/components/ui/follow-through";

const later = (ms: number) => new Promise((ready) => setTimeout(ready, ms));

export default function FollowThroughDemo(props: Partial<FollowThroughProps>) {
  const tries = React.useRef(0);
  return (
    <div className="grid min-h-svh place-items-center p-6">
      <div className="w-full max-w-md">
        <h2 className="text-2xl font-semibold tracking-tight">Invoice for the garden wall</h2>
        <p className="mt-2 leading-7 text-muted-foreground">Goes to Hạnh, with the photos from Friday.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <FollowThrough onPress={() => later(1800)} {...props}>
            Send invoice
          </FollowThrough>
          <FollowThrough
            onPress={() =>
              later(1100).then(() => {
                tries.current += 1;
                if (tries.current % 2) throw new Error("offline");
              })
            }
            busy="Uploading"
            done="Uploaded"
            className="bg-secondary text-secondary-foreground hover:bg-secondary/80 [&>span:first-child]:bg-foreground/10"
          >
            Upload photos
          </FollowThrough>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">The upload fails the first time, so you can see it ask for another go.</p>
      </div>
    </div>
  );
}
