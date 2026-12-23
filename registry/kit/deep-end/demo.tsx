"use client";

import type * as React from "react";

import { DeepEnd, type DeepEndProps } from "@/components/ui/deep-end";

function up(event: React.MouseEvent) {
  const surface = event.currentTarget.closest("section")!;
  surface.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  surface.focus({ preventScroll: true });
}

const STOPS = [
  { depth: 40, title: "Red was the first to go", text: "As deep as holiday divers may go, and not a red fish in sight. There are plenty. They just look gray." },
  { depth: 200, title: "The last green plant", text: "Below this line there is too little light to grow on. Nearly everything down here lives on what falls from above." },
  { depth: 1000, title: "Nobody has seen the sun from here", text: "Whatever glows from now on is alive. Stir the water a little." },
  { depth: 2992, title: "One breath, and a whale got this far", text: "A Cuvier's beaked whale with a small tag on its fin. No mammal was ever recorded deeper." },
  { depth: 3800, title: "The Titanic is down here", text: "It took 73 years to find her. You are about a third of the way." },
  { depth: 6000, title: "Here the sea has a floor, mostly", text: "Only the trenches go on. Put together, they are about the size of Australia." },
  {
    depth: 10935,
    title: "Stand Mount Everest in here",
    text: (
      <>
        Its top would still be two kilometers under water. This is Challenger Deep, and there is nothing below it.{" "}
        <button type="button" onClick={up} className="cursor-pointer rounded-sm font-medium text-white underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-white/60">
          Come up for air
        </button>
      </>
    ),
  },
];

export default function DeepEndDemo(props: Partial<DeepEndProps>) {
  return (
    <DeepEnd tabIndex={-1} aria-label="A way down through the sea" className="outline-none" stops={STOPS} {...props}>
      <h2 className="max-w-[12ch] text-[clamp(2.5rem,7cqw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance">Eleven kilometers, straight down</h2>
      <p className="mt-5 max-w-[24ch] text-lg leading-7 text-muted-foreground @3xl:max-w-[36ch]">Take this color card. Divers do, because water keeps the colors for itself, one after the other.</p>
    </DeepEnd>
  );
}
