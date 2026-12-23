"use client";

import * as React from "react";
import { Copy2Icon, HeartIcon, MagnifierMinusIcon, MagnifierPlusIcon, RotateImageClockwiseIcon, TrashIcon } from "@healing-icons/react";
import { HeartIcon as HeartFillIcon } from "@healing-icons/react/fill";

import { QuickFlick, type QuickFlickProps } from "@/components/ui/quick-flick";

interface Picture {
  key: number;
  src: string;
  name: string;
  scale: number;
  turn: number;
  liked: boolean;
}
const START: Picture[] = [
  { key: 1, src: "/art/tide.webp", name: "Evening at the beach", scale: 1, turn: 0, liked: false },
  { key: 2, src: "/art/vase.webp", name: "A vase with dry flowers", scale: 1, turn: 0, liked: true },
  { key: 3, src: "/art/petals.webp", name: "Petals from above", scale: 1, turn: 0, liked: false },
];

export default function QuickFlickDemo(props: Partial<QuickFlickProps>) {
  const [pictures, setPictures] = React.useState(START);
  const change = (key: number, next: (picture: Picture) => Partial<Picture>) => setPictures((all) => all.map((one) => (one.key === key ? { ...one, ...next(one) } : one)));

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-10 overflow-hidden p-6 text-center">
      <div className="flex min-h-72 flex-wrap items-center justify-center gap-5">
        {pictures.map(({ key, src, name, scale, turn, liked }) => (
          <QuickFlick
            key={key}
            press
            label={name}
            items={[
              { id: "bigger", label: "Bigger", icon: <MagnifierPlusIcon />, disabled: scale > 1.3, onSelect: () => change(key, (one) => ({ scale: one.scale + 0.2 })) },
              { id: "turn", label: "Turn", icon: <RotateImageClockwiseIcon />, onSelect: () => change(key, (one) => ({ turn: one.turn + 90 })) },
              { id: "copy", label: "Copy", icon: <Copy2Icon />, disabled: pictures.length > 5, onSelect: () => setPictures((all) => all.flatMap((one) => (one.key === key ? [one, { ...one, key: Math.max(...all.map((each) => each.key)) + 1 }] : one))) },
              { id: "smaller", label: "Smaller", icon: <MagnifierMinusIcon />, disabled: scale < 0.7, onSelect: () => change(key, (one) => ({ scale: one.scale - 0.2 })) },
              { id: "remove", label: "Remove", icon: <TrashIcon />, danger: true, onSelect: () => setPictures((all) => all.filter((one) => one.key !== key)) },
              { id: "like", label: liked ? "Unlike" : "Like", icon: liked ? <HeartFillIcon /> : <HeartIcon />, onSelect: () => change(key, (one) => ({ liked: !one.liked })) },
            ]}
            {...props}
          >
            <button type="button" aria-haspopup="menu" className="relative block size-28 rounded-2xl transition-[transform] duration-500 ease-[cubic-bezier(0.2,1.3,0.4,1)] outline-none focus-visible:ring-3 focus-visible:ring-ring sm:size-52 starting:scale-75" style={{ transform: `scale(${scale}) rotate(${turn}deg)` }}>
              <img src={src} alt={name} className="size-full rounded-2xl object-cover" />
              {liked && (
                <span className="absolute right-2.5 bottom-2.5 grid size-8 place-items-center rounded-full bg-white text-[#d3281d]" style={{ transform: `rotate(${-turn}deg)` }}>
                  <HeartFillIcon title="Liked" className="size-4.5" />
                </span>
              )}
            </button>
          </QuickFlick>
        ))}
        {!pictures.length && (
          <button type="button" onClick={() => setPictures(START)} className="h-11 rounded-full bg-foreground px-5 text-sm font-medium text-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            Bring them back
          </button>
        )}
      </div>
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Hold a picture, or flick it</h2>
        <p className="mt-2 text-muted-foreground">Up is always bigger. After a while you stop looking.</p>
      </div>
    </div>
  );
}
