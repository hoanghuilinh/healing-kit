"use client";

import * as React from "react";

import { SteadyStream, type SteadyStreamProps } from "@/components/ui/steady-stream";

const answer = `Your dough is **too warm**, not too wet. At 28°C it ferments about twice as fast as the recipe expects, so it goes slack before you shape it.

Try this on the next batch:

- Start with water from the fridge, around 8°C.
- Cut the first rise to **70 minutes**, and fold it twice.
- Shape as soon as it has grown by half, not doubled.

If it still spreads, drop the water by two percent. Keep a note of the kitchen temperature each time, it explains more bad loaves than the flour does.`;

/** Sends the answer the way a slow connection does: nothing for a while, then a lot at once. */
function useBursts(text: string) {
  const [length, setLength] = React.useState(0);
  React.useEffect(() => {
    if (length >= text.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const all = setTimeout(() => setLength(text.length));
      return () => clearTimeout(all);
    }
    const timer = setTimeout(() => setLength(length + 20 + Math.random() * 130), length ? 150 + Math.random() * 900 : 100);
    return () => clearTimeout(timer);
  }, [length, text]);
  return { text: text.slice(0, length), done: length >= text.length };
}

export default function SteadyStreamDemo(props: Partial<SteadyStreamProps>) {
  const stream = useBursts(answer);
  return (
    <div className="flex min-h-svh justify-center p-5 pt-[8svh]">
      <div className="w-full max-w-lg">
        <p className="mb-7 ml-auto w-fit max-w-[80%] rounded-3xl rounded-br-lg bg-secondary px-5 py-3 text-secondary-foreground">Why does my sourdough spread flat in summer?</p>
        <SteadyStream text={stream.text} done={stream.done} {...props} />
      </div>
    </div>
  );
}
