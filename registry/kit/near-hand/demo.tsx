"use client";

import * as React from "react";
import { CopyIcon, EyeIcon, FolderIcon, HeartIcon, Link2Icon, PenIcon, TrashIcon } from "@healing-icons/react";
import { HeartIcon as HeartFillIcon } from "@healing-icons/react/fill";

import { NearHand, type NearHandProps } from "@/components/ui/near-hand";

const start = [
  { id: 1, art: "tide", name: "Low tide", liked: false },
  { id: 2, art: "ridges", name: "Six in the morning", liked: true },
  { id: 3, art: "dunes", name: "No path", liked: false },
];

export default function NearHandDemo(props: Partial<NearHandProps>) {
  const [prints, setPrints] = React.useState(start);
  const next = React.useRef(4);
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-3xl flex-col justify-center gap-6 px-6 py-12">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Prints to hang</h2>
        <p className="mt-1.5 leading-7 text-muted-foreground">Right click one, or press and hold it.</p>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
        {prints.map((print) => (
          <li key={print.id}>
            <NearHand
              label={print.name}
              quick={[
                { label: "Copy", icon: <CopyIcon /> },
                { label: print.liked ? "Unlike" : "Like", icon: print.liked ? <HeartFillIcon /> : <HeartIcon />, onSelect: () => setPrints(prints.map((one) => (one === print ? { ...one, liked: !one.liked } : one))) },
                { label: "Link", icon: <Link2Icon /> },
                { label: "Bin", icon: <TrashIcon />, danger: true, onSelect: () => setPrints(prints.filter((one) => one !== print)) },
              ]}
              items={[
                { label: "Look closer", icon: <EyeIcon />, keys: "Space" },
                { label: "Rename", icon: <PenIcon />, keys: "F2" },
                { label: "Hang another one", icon: <CopyIcon />, keys: "⌘ D", onSelect: () => setPrints(prints.flatMap((one) => (one === print ? [one, { ...one, id: next.current++ }] : [one]))) },
                { label: "Move to a drawer", icon: <FolderIcon />, divide: true, disabled: true },
              ]}
              {...props}
            >
              <img src={`/art/${print.art}.webp`} alt="" draggable={false} className="aspect-[4/3] w-full rounded-2xl object-cover" />
            </NearHand>
            <p className="mt-2.5 flex items-center gap-1.5 px-1 text-sm font-medium">
              {print.name}
              {print.liked && <HeartFillIcon size={14} aria-label="Liked" />}
            </p>
          </li>
        ))}
      </ul>
      {prints.length === 0 && (
        <button type="button" onClick={() => setPrints(start)} className="h-10 self-start rounded-full border px-5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
          Bring them back
        </button>
      )}
    </div>
  );
}
