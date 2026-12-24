"use client";

import { CircleWarningIcon, XmarkIcon } from "@healing-icons/react";

import { useOwnFiles } from "./own-files";

/** Says over the picture why a file somebody brought cannot be used. */
export function Trouble() {
  const { trouble, forget } = useOwnFiles();
  return (
    <div role="alert" className="absolute inset-x-3 bottom-3 z-20 flex justify-center">
      {trouble && (
        <p className="flex max-w-md items-center gap-2.5 rounded-lg bg-popover py-1 pr-1 pl-3.5 text-label text-pretty text-popover-foreground shadow-work">
          <CircleWarningIcon size={18} className="shrink-0 text-destructive" />
          <span className="py-1.5">{trouble}</span>
          <button type="button" aria-label="Close" title="Close" onClick={forget} className="grid size-11 shrink-0 place-items-center self-start rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground lg:size-9">
            <XmarkIcon size={16} />
          </button>
        </p>
      )}
    </div>
  );
}
