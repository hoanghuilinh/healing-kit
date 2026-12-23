import Link from "next/link";
import { ArrowRightIcon } from "@healing-icons/react";

import { shaderEntry, shaders } from "@/lib/shaders";

import { MixerRow } from "./mixer-door";
import { ShaderCard } from "./shader-card";

const HANG = ["crystal", "satin", "halftone", "prism", "liquid-metal"];

/** The corner for shaders on the home page: a large one that runs, four that wait for a pointer. */
export function ShaderWall() {
  const [large, ...small] = HANG.map((id) => shaderEntry(shaders.find((shader) => shader.id === id)!));
  return (
    <section aria-labelledby="shaders" className="relative mt-32">
      <h2 id="shaders" className="text-title font-medium">{shaders.length} shaders</h2>
      <p className="mt-4 mb-12 max-w-lg text-lead text-pretty text-muted-foreground">Glass, silk, ink and northern lights, drawn by the graphics card. Try them on your own picture, then take the code.</p>
      <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:gap-x-8 lg:grid-cols-4">
        <ShaderCard entry={large} run="seen" tall sizes="(min-width: 1024px) 46vw, 100vw" className="col-span-2 lg:row-span-2" />
        {small.map((entry) => <ShaderCard key={entry.id} entry={entry} />)}
      </div>
      <Link href="/shaders" className="group mt-14 inline-flex min-h-11 items-center gap-2.5 text-lead font-medium underline-offset-4 hover:underline">
        See all {shaders.length} shaders
        <ArrowRightIcon size={20} className="transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
      </Link>
      <MixerRow />
    </section>
  );
}
