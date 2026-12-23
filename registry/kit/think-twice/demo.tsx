"use client";

import * as React from "react";
import { TrashIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { ThinkTwice, useThinkTwice, type ThinkTwiceProps } from "@/components/ui/think-twice";

const start = [
  { id: "tide", name: "October by the sea", photos: 214, goes: ["214 photos and their captions", "12 comments from Minh and Bảo"], stays: ["The 8 prints you ordered", "Copies that friends saved"] },
  { id: "meadow", name: "The long way home", photos: 96, goes: ["96 photos and their captions"], stays: ["The prints on your wall"] },
  { id: "ridges", name: "Above the clouds", photos: 41, goes: ["41 photos and their captions", "The link you shared with Ines"], stays: ["Copies that friends saved"] },
];

function Albums() {
  const { ask, going } = useThinkTwice();
  const heading = React.useRef<HTMLHeadingElement>(null);
  const [albums, setAlbums] = React.useState(start);

  const remove = async (album: (typeof start)[number]) => {
    const sure = await ask({
      id: album.id,
      title: `Delete ${album.name}?`,
      goes: album.goes,
      stays: album.stays,
      keep: "Keep the album",
      action: `Delete ${album.photos} photos`,
      doing: `Deleting ${album.photos} photos`,
      picture: <img src={`/art/${album.id}.webp`} alt="" />,
    });
    if (!sure) return;
    setAlbums((now) => now.filter((other) => other.id !== album.id));
    heading.current?.focus();
  };
  const empty = async () => {
    const sure = await ask({
      id: "all",
      title: "Delete every album?",
      goes: ["All your albums, photos and captions", "Links you shared, for everyone who has them"],
      stays: ["Your account and your orders"],
      type: "every album",
      keep: "Keep them",
      action: "Delete everything",
      doing: "Deleting everything",
    });
    if (sure) setAlbums([]);
  };

  return (
    <div className="mx-auto w-full max-w-3xl p-5 pt-[8svh]">
      <h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
        Albums
      </h2>
      <ul className="mt-4 grid gap-x-4 gap-y-6 sm:grid-cols-3">
        {albums.map((album) => (
          <li key={album.id} className={cn("transition-[opacity,scale] duration-300 motion-reduce:transition-none", (going === album.id || going === "all") && "scale-95 opacity-25")}>
            <img src={`/art/${album.id}.webp`} alt="" className="aspect-3/2 w-full rounded-2xl object-cover" />
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="min-w-0 text-sm">
                <span className="block truncate font-medium">{album.name}</span>
                <span className="text-muted-foreground">{album.photos} photos</span>
              </p>
              <button type="button" aria-label={`Delete ${album.name}`} onClick={() => remove(album)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/80">
                <TrashIcon size={19} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {albums.length > 0 ? (
        <button type="button" onClick={empty} className="mt-6 h-11 rounded-full border px-5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/80">
          Delete every album
        </button>
      ) : (
        <button type="button" onClick={() => setAlbums(start)} className="mt-6 h-11 rounded-full border px-5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/80">
          Put the albums back
        </button>
      )}
    </div>
  );
}

export default function ThinkTwiceDemo(props: Partial<ThinkTwiceProps>) {
  return (
    <div className="min-h-dvh">
      <ThinkTwice {...props}>
        <Albums />
      </ThinkTwice>
    </div>
  );
}
