"use client";

import * as React from "react";

import { PageDial, type PageDialProps } from "@/components/ui/page-dial";

const art = ["tide", "arches", "ridges", "petals", "night", "vase", "dunes", "blocks", "stones", "meadow", "cup", "silk"];

export default function PageDialDemo(props: Partial<PageDialProps>) {
  const [page, setPage] = React.useState(37);
  return (
    <div className="grid min-h-svh place-items-center p-6">
      <div className="w-full max-w-lg">
        <h2 className="text-2xl font-semibold tracking-tight">Print room</h2>
        <p className="mt-1 text-muted-foreground">Drawer by drawer, three prints to a page.</p>
        <ul key={page} className="mt-5 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <li key={i} className="transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0" style={{ transitionDelay: `${i * 50}ms` }}>
              <img src={`/art/${art[(page * 3 + i * 5) % 12]}.webp`} alt="" className="aspect-[3/4] w-full rounded-lg object-cover" />
              <p className="mt-2 text-sm text-muted-foreground tabular-nums">No. {page * 3 - 2 + i}</p>
            </li>
          ))}
        </ul>
        <PageDial pages={240} page={page} onPageChange={setPage} className="mx-auto mt-6" {...props} />
      </div>
    </div>
  );
}
