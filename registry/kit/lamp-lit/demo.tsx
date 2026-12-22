import { AnchorIcon, BookOpenIcon, CloudIcon, CompassIcon, LeafIcon, MoonIcon } from "@healing-icons/react";

import { LampLit, type LampLitProps } from "@/components/ui/lamp-lit";

const cards = [
  { icon: <CompassIcon />, title: "Find the way", text: "Paths drawn by people who walked them, not by satellites.", href: "#way" },
  { icon: <CloudIcon />, title: "Read the sky", text: "Weather for the next three hours, and nothing after that.", href: "#sky" },
  { icon: <AnchorIcon />, title: "Know the water", text: "Tides, depth, and which stones move under your feet.", href: "#water" },
  { icon: <LeafIcon />, title: "Eat what grows", text: "Two hundred plants, with the ones to leave alone marked in red.", href: "#eat" },
  { icon: <MoonIcon />, title: "Sleep outside", text: "Flat ground, morning sun, and no road in earshot.", href: "#sleep" },
  { icon: <BookOpenIcon />, title: "Write it down", text: "A notebook that works in rain and without a signal.", href: "#write" },
];

export default function LampLitDemo(props: Partial<LampLitProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-4xl">
        <h2 className="mb-8 text-3xl font-semibold tracking-tight">For days without a plan</h2>
        <LampLit cards={cards} {...props} />
      </div>
    </div>
  );
}
