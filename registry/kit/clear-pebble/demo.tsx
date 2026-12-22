"use client";

import * as React from "react";
import { HeartIcon, MagnifierIcon, PhotoAlbumIcon, PlusIcon, UserIcon } from "@healing-icons/react";

import { ClearPebble, type ClearPebbleProps } from "@/components/ui/clear-pebble";

const tabs = [
  { label: "Library", icon: <PhotoAlbumIcon size={21} /> },
  { label: "Loved", icon: <HeartIcon size={21} /> },
  { label: "Search", icon: <MagnifierIcon size={21} /> },
  { label: "You", icon: <UserIcon size={21} /> },
];
const art = ["petals", "tide", "arches", "blocks", "vase", "night", "meadow", "dunes", "cup", "stones", "silk", "ridges"];

export default function ClearPebbleDemo(props: Partial<ClearPebbleProps>) {
  const [at, setAt] = React.useState("Library");

  return (
    <div className="relative h-svh overflow-hidden bg-background">
      <div tabIndex={0} role="region" aria-label="Pictures" className="h-full overflow-y-auto p-1.5 outline-none">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {[...art, ...art.toReversed()].map((name, i) => (
            <img key={i} src={`/art/${name}.webp`} alt="" className="aspect-square w-full rounded-lg object-cover" />
          ))}
        </div>
      </div>
      <ClearPebble className="absolute top-5 left-5 rounded-3xl">
        <h2 className="px-5 pt-3 text-lg font-semibold tracking-tight">A slow summer</h2>
        <p className="px-5 pb-3.5 text-sm font-medium">24 pictures</p>
      </ClearPebble>
      <div className="absolute inset-x-0 bottom-6 flex justify-center gap-2.5">
        <ClearPebble {...props}>
          <nav aria-label="Main" className="flex p-1.5">
            {tabs.map(({ label, icon }) => (
              <button key={label} type="button" aria-current={at === label ? "page" : undefined} onClick={() => setAt(label)} className="grid h-13 w-16 place-items-center rounded-full pt-0.5 text-xs font-medium outline-none hover:bg-white/25 focus-visible:ring-3 focus-visible:ring-ring aria-[current]:bg-white/45 dark:hover:bg-white/8 dark:aria-[current]:bg-white/15">
                {icon}
                {label}
              </button>
            ))}
          </nav>
        </ClearPebble>
        <ClearPebble className="aspect-square">
          <button type="button" aria-label="Add a picture" className="grid size-16 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring">
            <PlusIcon size={24} />
          </button>
        </ClearPebble>
      </div>
    </div>
  );
}
