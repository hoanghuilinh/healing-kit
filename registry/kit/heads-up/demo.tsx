import { ShipIcon } from "@healing-icons/react";

import { HeadsUp, type HeadsUpProps } from "@/components/ui/heads-up";

const notes = [
  { text: "The first boat goes back to 6:50 on Saturday.", action: "New times", href: "#times" },
  { text: "Dogs cross for free until the end of March.", action: "Bring yours", href: "#dogs" },
  { text: "Fog this morning. The 9:40 leaves at ten.", action: "Follow it", href: "#fog" },
];

export default function HeadsUpDemo(props: Partial<HeadsUpProps>) {
  return (
    <div className="flex min-h-svh flex-col">
      <HeadsUp notes={notes} className="bg-amber-300 text-neutral-950" {...props} />
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-5 py-4 font-semibold sm:px-8">
        <ShipIcon size={22} /> Slow Ferry
        <a href="#tickets" className="ml-auto flex h-11 items-center rounded-full bg-primary px-5 text-sm text-primary-foreground outline-offset-2 outline-ring focus-visible:outline-3">
          Tickets
        </a>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-5 pb-8 sm:px-8">
        <h2 className="max-w-3xl pt-8 pb-8 text-5xl font-semibold tracking-tight text-balance sm:pt-14 sm:text-7xl">Eleven minutes, and the city is behind you</h2>
        <img src="/art/tide.webp" alt="The sea at dusk, seen from the boat" className="aspect-3/2 w-full rounded-3xl object-cover object-[50%_60%] sm:aspect-21/9" />
      </div>
    </div>
  );
}
