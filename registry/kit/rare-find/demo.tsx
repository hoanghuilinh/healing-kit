import { StarIcon } from "@healing-icons/react/fill";

import { RareFind, type RareFindProps } from "@/components/ui/rare-find";
import { cn } from "@/lib/utils";

const CARDS = [
  { number: "07", name: "Moon, No Clouds", line: "Best with the car lights off.", src: "/art/meadow.webp", fit: "object-[72%_50%]" },
  { number: "12", name: "First Flower", line: "Nobody planted it. It came anyway.", src: "/art/petals.webp" },
  { number: "31", name: "Five Flat Stones", line: "Stacked by a stranger, still standing.", src: "/art/stones.webp", fit: "object-[50%_70%]" },
];

/** What is printed on a card. Whatever has `z-1` is printed on top of the foil. */
function Print({ number, name, line, src, fit }: (typeof CARDS)[number]) {
  return (
    <div className="flex size-full flex-col bg-[#f7f0e2] p-3 text-[#2a2119]">
      <img src={src} alt="" draggable={false} className={cn("min-h-0 w-full flex-1 rounded-lg object-cover", fit)} />
      <div className="relative z-1 px-1 pt-3 pb-1">
        <h2 className="flex items-baseline justify-between gap-3 text-lg leading-tight font-bold tracking-tight">
          {name}
          <span className="text-sm font-semibold tabular-nums opacity-70">{number}</span>
        </h2>
        <p className="mt-0.5 flex items-end justify-between gap-3 text-sm leading-snug text-[#2a2119]/75">
          {line}
          <StarIcon size={18} className="shrink-0 text-[#2a2119]" />
        </p>
      </div>
    </div>
  );
}

export default function RareFindDemo(props: Partial<RareFindProps>) {
  const [moon, flower, stones] = CARDS;
  const side = "aspect-5/7 w-60 max-md:hidden";
  return (
    <div className="flex min-h-svh items-center justify-center overflow-hidden bg-background p-6">
      <RareFind foil="rings" center={[0.7, 0.22]} shine={0.7} className={cn(side, "-mr-6 -rotate-6")}>
        <Print {...moon} />
      </RareFind>
      <RareFind center={[0.5, 0.4]} {...props} className="z-1 aspect-5/7 w-72 sm:w-80">
        <Print {...flower} />
      </RareFind>
      <RareFind foil="scales" className={cn(side, "-ml-6 rotate-6")}>
        <Print {...stones} />
      </RareFind>
    </div>
  );
}
