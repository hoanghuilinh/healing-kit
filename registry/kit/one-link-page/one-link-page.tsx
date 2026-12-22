"use client";

import * as React from "react";
import { ArrowUpRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { PassItOn } from "@/components/ui/pass-it-on";
import { PointHere } from "@/components/ui/point-here";

export interface LinkTile {
  title: string;
  /** Small text under it. */
  note?: string;
  href: string;
  /** Fills the tile. The text on it turns white. */
  image?: string;
  icon?: React.ReactNode;
  /** Color of the tile. Behind a picture it still colors the page when someone rests on it. */
  color?: string;
  /** Color of the text on it. */
  ink?: string;
  /** Two across is wide, and two by two is big. */
  size?: "small" | "wide" | "big";
}

export interface OneLinkPageProps extends Omit<React.ComponentProps<"main">, "children"> {
  name: string;
  /** Who you are, in one line. */
  line: string;
  /** Your picture, or a mark. */
  face?: string;
  tiles: LinkTile[];
  /** Address of this page. With it come a share button and a code to scan. */
  address?: string;
  /** Runs when a tile is opened, to count what people come for. */
  onVisit?: (tile: LinkTile) => void;
}

/** The one link you put everywhere. Everything you do is a tile, and the page takes on the color of the one you rest on. */
export function OneLinkPage({ name, line, face, tiles, address, onVisit, className, style, ...props }: OneLinkPageProps) {
  const [tint, setTint] = React.useState("transparent");
  const cell = "transition-[translate,rotate] duration-700 ease-[cubic-bezier(0.2,1.1,0.3,1)] motion-reduce:transition-none starting:translate-y-16 starting:rotate-4";
  return (
    <main
      className={cn("min-h-svh bg-background text-foreground transition-[background-color] duration-700 motion-reduce:transition-none", className)}
      style={{ backgroundColor: `color-mix(in oklab, ${tint} 16%, var(--background))`, ...style }}
      {...props}
    >
      <div className="@container mx-auto w-full max-w-5xl px-5 py-8 [--cell:calc((100cqw-var(--gap))/2)] [--gap:0.75rem] sm:px-8 sm:py-12 sm:[--cell:calc((100cqw-3*var(--gap))/4)] sm:[--gap:1rem]">
        <header className="flex flex-wrap items-center gap-x-6 gap-y-4">
          {face && <img src={face} alt="" className="size-18 rounded-full object-cover sm:size-28" />}
          <div className="min-w-0 flex-1 basis-full max-sm:order-1 sm:basis-60">
            <h1 className="text-4xl leading-none font-semibold tracking-tight text-balance sm:text-6xl">{name}</h1>
            <p className="mt-2.5 text-lg leading-6.5 text-pretty text-foreground/75">{line}</p>
          </div>
          {address && <PassItOn title={name} href={address} image={tiles.find((one) => one.image)?.image} text={line} className="ml-auto" />}
        </header>
        <ul className="mt-8 grid auto-rows-(--cell) grid-flow-dense grid-cols-2 gap-(--gap) sm:mt-12 sm:grid-cols-4">
          {tiles.map((tile, i) => {
            const { title, note, href, image, icon, color = "var(--secondary)", ink, size = "small" } = tile;
            return (
              <li key={href + title} className={cn(cell, size !== "small" && "col-span-2", size === "big" && "row-span-2")} style={{ transitionDelay: `${i * 45}ms` }}>
                <a
                  href={href}
                  onClick={() => onVisit?.(tile)}
                  onPointerEnter={() => setTint(color)}
                  onPointerLeave={() => setTint("transparent")}
                  onFocus={() => setTint(color)}
                  onBlur={() => setTint("transparent")}
                  className="group relative isolate flex size-full flex-col justify-between overflow-clip rounded-[1.75rem] p-4 outline-offset-3 outline-ring transition-[scale] duration-300 focus-visible:outline-3 active:scale-98 motion-reduce:transition-none sm:p-5"
                  style={{ backgroundColor: color, color: image ? "#fff" : (ink ?? "var(--secondary-foreground)") }}
                >
                  {image && (
                    <>
                      <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover transition-[scale] duration-900 ease-out group-hover:scale-105 motion-reduce:transition-none" />
                      {/* The shade under the words is a darker cut of the tile's own color, so the picture never turns grey. */}
                      <span className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-linear-to-t from-(--shade) from-20% to-transparent" style={{ "--shade": `color-mix(in srgb, color-mix(in oklab, ${color} 34%, #000) 84%, transparent)` } as React.CSSProperties} />
                    </>
                  )}
                  <span className="flex items-start justify-between">
                    <span className="[&>svg]:size-7 sm:[&>svg]:size-8">{icon}</span>
                    <span className={cn("grid size-7 place-items-center rounded-full", image && "bg-black/40")}>
                      <ArrowUpRightIcon size={18} className="transition-[translate] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
                    </span>
                  </span>
                  <span>
                    <span className={cn("block font-semibold tracking-tight text-balance", size === "big" ? "text-3xl leading-8 sm:text-4xl sm:leading-10" : size === "wide" ? "text-2xl leading-7" : "text-lg leading-5.5 sm:text-xl sm:leading-6")}>{title}</span>
                    {note && <span className="mt-1 block text-sm leading-4.5 text-pretty opacity-90">{note}</span>}
                  </span>
                </a>
              </li>
            );
          })}
          {address && (
            <li className={cn(cell, "relative")} style={{ transitionDelay: `${tiles.length * 45}ms` }}>
              <PointHere value={address} label={`Code for ${name}`} paper="#f4ead8" ink="#1c1917" className="size-full overflow-clip rounded-[1.75rem]" />
            </li>
          )}
        </ul>
        {address && <p className="mt-5 text-center text-sm text-foreground/75">Let a friend point a phone at the code, and the page is theirs too.</p>}
      </div>
    </main>
  );
}
