"use client";

import * as React from "react";
import { ImagePlusIcon, VideoIcon } from "@healing-icons/react";

import { MORE_SAMPLES, SAMPLES, VIDEOS } from "@/lib/pictures";
import { cn } from "@/lib/utils";

import { useOwnFiles } from "./own-files";

interface PicturesProps {
  /** Still ones, or ones that play. */
  what?: "picture" | "video";
  /** The name of a sample, or "own" for the one the visitor brought. */
  value: string;
  onPick: (name: string) => void;
  /** The one it starts with. */
  first?: string;
  /** Offer every sample there is. */
  all?: boolean;
  className?: string;
}

/** Pictures or videos to try it on, the visitor's own one first. */
export function Pictures({ what = "picture", value, onPick, first = "", all, className }: PicturesProps) {
  const { files, bring } = useOwnFiles();
  const mine = files[what];
  const samples = what === "video" ? VIDEOS : all ? { ...SAMPLES, ...MORE_SAMPLES } : first in MORE_SAMPLES ? { [first]: MORE_SAMPLES[first], ...SAMPLES } : SAMPLES;
  const frame = (on: boolean) => cn("block size-9 rounded-[3px] bg-secondary object-cover outline-offset-2", on && "outline-2 outline-foreground");
  const Icon = what === "video" ? VideoIcon : ImagePlusIcon;
  return (
    <div role="group" aria-label={what === "video" ? "Video" : "Picture"} className={cn("flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]", className)}>
      <label title={`Use your own ${what}`} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground outline-offset-[-3px] outline-ring hover:bg-secondary hover:text-foreground has-focus-visible:outline-2">
        <Icon size={19} />
        <input
          type="file"
          accept={what === "video" ? "video/*" : "image/*"}
          aria-label={`Use your own ${what}`}
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (file && (await bring(what, file))) onPick("own");
          }}
        />
      </label>
      {mine && (
        <button type="button" title={mine.name} aria-label={`Your ${what}, ${mine.name}`} aria-pressed={value === "own"} onClick={() => onPick("own")} className="grid size-11 shrink-0 place-items-center">
          {what === "video" ? <video src={mine.url} muted playsInline preload="metadata" className={frame(value === "own")} /> : <img src={mine.url} alt="" className={frame(value === "own")} />}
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
