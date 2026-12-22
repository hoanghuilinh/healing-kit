"use client";

import { FinishMyLine, type FinishMyLineProps } from "@/components/ui/finish-my-line";

const lines = [
  "Dear Marta,",
  "Thank you for the spare key.",
  "The plum tree has gone a little mad this year, and we cannot eat it all.",
  "Come by on Sunday, any time after four, and bring the biggest bowl you own.",
  "If it rains we will sit in the kitchen.",
  "Please do not bring a cake, there are already two.",
  "Do you still have our ladder?",
  "I will leave the gate open for you.",
  "We would love to see the children too.",
  "See you on Sunday,",
  "The people at number nine",
];

/** Stands in for your model. It finishes a line it knows, or offers the next one. */
async function suggest(text: string, signal: AbortSignal) {
  await new Promise((done) => setTimeout(done, 160));
  if (signal.aborted) return "";
  const small = text.toLowerCase();
  for (const line of lines) {
    for (let n = Math.min(line.length - 1, text.length); n > 1; n--) {
      const starts = n === text.length || /\s/.test(small[small.length - n - 1]);
      if (starts && small.endsWith(line.slice(0, n).toLowerCase())) return line.slice(n);
    }
  }
  const next = /[.,!?]\s*$/.test(text) && lines.find((line) => !small.includes(line.toLowerCase()));
  if (!next) return "";
  return (/\s$/.test(text) ? "" : text.endsWith(",") ? "\n\n" : next.endsWith(",") ? "\n\n" : " ") + next;
}

export default function FinishMyLineDemo(props: Partial<FinishMyLineProps>) {
  return (
    <div className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center p-5 sm:p-8">
      <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">A note for next door</h2>
      <p className="mt-3 mb-8 text-lg text-muted-foreground">Write a few words. The rest of the line is on us.</p>
      <FinishMyLine aria-label="Your note" suggest={suggest} defaultValue={"Dear Marta,\n\nThank you for the spare key. The plum tree"} rows={7} spellCheck={false} className="sm:text-xl sm:leading-relaxed" {...props} />
    </div>
  );
}
