"use client";

import * as React from "react";
import { BarnDoors, IrisWipe, NoiseDissolve, PagePeel } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photos = [
  { src: "/art/tide.webp", alt: "The sun low over the sea" },
  { src: "/art/dunes.webp", alt: "Orange sand dunes" },
  { src: "/art/ridges.webp", alt: "Blue mountains in the mist" },
  { src: "/art/meadow.webp", alt: "White flowers under a full moon" },
];

const cuts: Record<string, (top: React.ReactNode, gone: number, back: boolean) => React.ReactNode> = {
  Circle: (top, gone, back) => <IrisWipe progress={gone} invert={back} feather={0.02}>{top}</IrisWipe>,
  Dissolve: (top, gone, back) => <NoiseDissolve progress={gone} invert={back} scale={3} softness={0.12}>{top}</NoiseDissolve>,
  Curtains: (top, gone, back) => <BarnDoors progress={gone} invert={back} feather={0.04}>{top}</BarnDoors>,
  "Page turn": (top, gone) => <PagePeel amount={gone} radius={0.16}>{top}</PagePeel>,
};

const names = Object.keys(cuts);

export default function ShaderCutDemo(props: Partial<ShaderCutProps>) {
  const [index, setIndex] = React.useState(0);
  const [name, setName] = React.useState(names[0]);
  const [auto, setAuto] = React.useState(true);
  const photo = photos[index % photos.length];

  // Shows all four in turn until someone picks one.
  React.useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => {
      setName(names[(names.indexOf(name) + 1) % names.length]);
      setIndex(index + 1);
    }, 3200);
    return () => clearTimeout(timer);
  }, [auto, index, name]);

  return (
    <div className="mx-auto grid max-w-3xl gap-3 p-4 text-sm text-foreground">
      <ShaderCut className="aspect-4/3 rounded-2xl" src={photo.src} alt={photo.alt} cut={cuts[name]} {...props} />
      <div role="group" aria-label="Transition" className="flex flex-wrap gap-2">
        {names.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === name}
            onClick={() => {
              setAuto(false);
              setName(key);
              setIndex(index + 1);
            }}
            className="h-9 rounded-full border px-4 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}
