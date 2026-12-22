"use client";

import * as React from "react";

import { ThinkingSteps, type ThinkingStepsProps } from "@/components/ui/thinking-steps";

const work = [
  { title: "Reading the lease you attached", detail: "14 pages, signed in March. The notice period is on page 9." },
  { title: "Checking the notice period", detail: "Two months, counted from the first day of the next month." },
  { title: "Looking up the public holidays", detail: "The office is closed April 30 and May 1, so the letter should arrive before that." },
  { title: "Working out the last day", detail: "Sent by April 28, the lease ends on June 30." },
];

export default function ThinkingStepsDemo(props: Partial<ThinkingStepsProps>) {
  const [count, setCount] = React.useState(2);
  const done = count > work.length;

  React.useEffect(() => {
    if (done || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setCount(count + 1), 2400);
    return () => clearTimeout(timer);
  }, [count, done]);

  return (
    <div className="flex min-h-svh justify-center p-5 pt-[12svh]">
      <div className="w-full max-w-lg">
        <p className="mb-6 ml-auto w-fit max-w-[80%] rounded-3xl rounded-br-lg bg-secondary px-5 py-3 text-secondary-foreground">When can I move out if I give notice this week?</p>
        <ThinkingSteps steps={work.slice(0, count)} done={done} summary="Checked your lease in 4 steps" defaultOpen {...props} />
        {done && (
          <p className="mt-4 text-base leading-7 transition-opacity duration-700 motion-reduce:transition-none starting:opacity-0">
            <strong className="font-semibold">June 30.</strong> Send the letter by April 28 so it arrives before the holiday.
          </p>
        )}
      </div>
    </div>
  );
}
