import { ArrowDownIcon } from "@healing-icons/react";

import { FullCircle, type FullCircleProps } from "@/components/ui/full-circle";

const prints = [
  { src: "/art/dunes.webp", name: "Dunes" },
  { src: "/art/petals.webp", name: "Petals" },
  { src: "/art/arches.webp", name: "Arches" },
  { src: "/art/stones.webp", name: "Stones" },
];

export default function FullCircleDemo(props: Partial<FullCircleProps>) {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-10 sm:py-12">
      <h2 className="max-w-2xl text-5xl leading-none font-semibold tracking-tight text-balance sm:text-7xl">Paper you will want to frame</h2>
      <div className="relative mt-8 sm:mt-12">
        <img src="/art/ridges.webp" alt="Mountain ridges, one behind the other" className="aspect-4/5 w-full rounded-3xl object-cover sm:aspect-2/1" />
        <FullCircle text="Open from Thursday" className="absolute! right-4 -bottom-10 bg-amber-300 text-neutral-950 sm:-top-20 sm:right-10 sm:bottom-auto" {...props}>
          <a href="#prints" aria-label="Go to the prints" className="grid size-16 place-items-center rounded-full outline-neutral-950 transition-[scale] hover:scale-115 focus-visible:outline-3 motion-reduce:transition-none">
            <ArrowDownIcon size={30} />
          </a>
        </FullCircle>
      </div>
      <ul id="prints" className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 sm:mt-14 sm:gap-x-8">
        {prints.map(({ src, name }) => (
          <li key={name}>
            <img src={src} alt="" className="aspect-4/5 w-full rounded-2xl object-cover" />
            <h3 className="mt-3 text-lg font-medium">{name}</h3>
          </li>
        ))}
      </ul>
    </div>
  );
}
