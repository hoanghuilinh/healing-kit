"use client";

import { MegaNav, type MegaNavProps } from "@/components/ui/mega-nav";

const links = [
  {
    label: "Journeys",
    items: [
      { label: "Coast by train", href: "#coast", note: "Six days, two ferries, no flights", art: "/art/tide.webp" },
      { label: "Desert on foot", href: "#desert", note: "Walk early, rest at noon", art: "/art/dunes.webp" },
      { label: "Ridge to ridge", href: "#ridge", note: "Four huts above the clouds", art: "/art/ridges.webp" },
    ],
  },
  {
    label: "Stays",
    items: [
      { label: "City rooms", href: "#city", note: "Quiet courtyards near a station", art: "/art/night.webp" },
      { label: "Old houses", href: "#houses", note: "Thick walls, cool floors", art: "/art/arches.webp" },
      { label: "Under the stars", href: "#stars", note: "A tent, a lamp, a field", art: "/art/meadow.webp" },
      { label: "Slow mornings", href: "#mornings", note: "Coffee before the map", art: "/art/cup.webp" },
    ],
  },
  { label: "Prices", href: "#prices" },
  { label: "Journal", href: "#journal" },
];

export default function MegaNavDemo(props: Partial<MegaNavProps>) {
  return (
    <div className="min-h-svh">
      <MegaNav
        links={links}
        brand={
          <a href="#home" className="flex h-11 items-center text-lg font-semibold tracking-tight">
            Farwell
          </a>
        }
        className="border-b"
        {...props}
      >
        <a href="#plan" className="flex h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Plan a trip
        </a>
      </MegaNav>
      <div className="px-5 pt-16 pb-10 md:pt-24">
        <h2 className="max-w-xl text-4xl font-semibold tracking-tight text-balance md:text-5xl">Go slower and see more of it.</h2>
        <p className="mt-4 max-w-md leading-7 text-muted-foreground">Trips by train, boat and boot, planned by people who took them first.</p>
        <img src="/art/ridges.webp" alt="" className="mt-10 aspect-[4/3] w-full rounded-3xl object-cover md:aspect-[5/2]" />
      </div>
    </div>
  );
}
