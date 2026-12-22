"use client";

import * as React from "react";

import { DraftReview, type DraftReviewProps } from "@/components/ui/draft-review";

const before = `Hi Hạnh,

I just wanted to quickly check if it would be possible for you to maybe move our call to Thursday? I have not finished the drawings and I am very sorry about it.

The kitchen plan is basically done. The stairs is still open because we need the number from the builder.

Thanks,
Minh`;

const after = `Hi Hạnh,

Could we move our call to Thursday at 10:00? I need two more days to finish the drawings, sorry about that.

The kitchen plan is done. The stairs are still open because we need the measurements from the builder.

Thanks,
Minh`;

export default function DraftReviewDemo(props: Partial<DraftReviewProps>) {
  const [sent, setSent] = React.useState(false);
  return (
    <div className="flex min-h-svh justify-center p-5 pt-[8svh]">
      <div className="w-full max-w-xl">
        <h2 className="text-2xl font-semibold tracking-tight">Moving the call</h2>
        <p className="mt-1 mb-6 text-muted-foreground">{sent ? "Copied into your message." : "Press a change to flip it back to your own words."}</p>
        <DraftReview before={before} after={after} onDone={() => setSent(true)} onChange={() => setSent(false)} {...props} />
      </div>
    </div>
  );
}
