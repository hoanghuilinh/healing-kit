"use client";

import * as React from "react";

import { FourTakes, type Take, type FourTakesProps } from "@/components/ui/four-takes";

const views = [
  ["dunes", "Sand dunes with long shadows"],
  ["tide", "The sea with a low sun"],
  ["night", "City windows after dark"],
  ["ridges", "Five ridges in the haze"],
];

export default function FourTakesDemo(props: Partial<FourTakesProps>) {
  const [round, setRound] = React.useState(0);
  const [time, setTime] = React.useState(0);
  const [kept, setKept] = React.useState("");

  // In a real app the progress comes from your model.
  React.useEffect(() => {
    const start = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Date.now();
    const timer = setInterval(() => {
      setTime(Date.now() - start);
      if (Date.now() - start > 6000) clearInterval(timer);
    }, 220);
    return () => clearInterval(timer);
  }, [round]);

  const takes: Take[] = views.map(([name, alt], i) => ({ id: name, src: `/art/${name}.webp`, alt, progress: Math.min(1, Math.max(0, (time - i * 420) / (2100 + i * 700))) }));
  const again = () => {
    setTime(0);
    setKept("");
    setRound(round + 1);
  };
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-5">
      <FourTakes prompt="The view from a slow train, early evening" takes={takes} onAgain={again} onMore={again} onKeep={setKept} {...props} />
      <p role="status" className="mt-4 h-5 text-sm text-muted-foreground">{kept && "Kept. It is in your pictures now."}</p>
    </div>
  );
}
