"use client";

import * as React from "react";
import { ImagePlusIcon } from "@healing-icons/react";

import { SAMPLES } from "@/lib/pictures";
import { cn } from "@/lib/utils";

import { useOwnPicture } from "./own-files";

/** These only join the row of a shader that starts with one of them. */
const OTHERS: Record<string, string> = { lamp: "Desk lamp", meadow: "Meadow", radio: "Radio", silk: "Silk" };

interface PicturesProps {
  /** The name of a sample, or "own" for the one the visitor brought. */
  value: string;
  onPick: (name: string) => void;
  /** The one it starts with. */
  first?: string;
  className?: string;
}

/** Pictures to try it on, the visitor's own one first. */
export function Pictures({ value, onPick, first = "", className }: PicturesProps) {
  const { picture, bring } = useOwnPicture();
  const samples = first in OTHERS ? { [first]: OTHERS[first], ...SAMPLES } : SAMPLES;
  const frame = (on: boolean) => cn("block size-9 rounded-[3px] bg-secondary object-cover outline-offset-2", on && "outline-2 outline-foreground");
  return (
    <div role="group" aria-label="Picture" className={cn("flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]", className)}>
      <label title="Use your own picture" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground outline-offset-[-3px] outline-ring hover:bg-secondary hover:text-foreground has-focus-visible:outline-2">
        <ImagePlusIcon size={19} />
        <input
          type="file"
          accept="image/*"
          aria-label="Use your own picture"
          className="sr-only"
          onChange={(event) => {
            if (!event.target.files?.[0]) return;
            bring(event.target.files[0]);
            onPick("own");
          }}
        />
      </label>
      {picture && (
        <button type="button" title={picture.name} aria-label={`Your picture, ${picture.name}`} aria-pressed={value === "own"} onClick={() => onPick("own")} className="grid size-11 shrink-0 place-items-center">
          <img src={picture.url} alt="" className={frame(value === "own")} />
        </button>
      )}
      {Object.entries(samples).map(([name, title]) => (
        <button key={name} type="button" title={title} aria-label={title} aria-pressed={value === name} onClick={() => onPick(name)} className="grid size-11 shrink-0 place-items-center">
          <img src={`/art/small/${name}.webp`} alt="" width={36} height={36} loading="lazy" className={frame(value === name)} />
        </button>
      ))}
    </div>
  );
}
