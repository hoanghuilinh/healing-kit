import { BentoWall, type BentoWallItem, type BentoWallProps } from "@/components/ui/bento-wall";

const items: BentoWallItem[] = [
  { title: "Walks that end somewhere good", text: "Every route finishes at a bakery, a bench or a boat.", size: "large", tone: "light", visual: <img src="/art/ridges.webp" alt="" /> },
  { title: "No map needed", text: "Your phone taps left or right. Look at the hills.", visual: <div className="grid h-full place-items-center text-6xl font-semibold tracking-tighter">320 m</div> },
  { title: "Lit until late", tone: "light", visual: <img src="/art/night.webp" alt="" />, size: "tall" },
  { title: "Works without signal", text: "Save a whole valley in 40 MB.", visual: <div className="flex h-full items-end gap-1.5 px-6 pt-8 *:flex-1 *:rounded-t-md *:bg-foreground/15"><i className="h-1/4" /><i className="h-2/5" /><i className="h-3/5" /><i className="h-4/5 bg-foreground/80!" /><i className="h-1/2" /></div> },
  { title: "Tides, told in advance", text: "It knows when the causeway goes under.", size: "wide", tone: "light", visual: <img src="/art/tide.webp" alt="" /> },
  { title: "Leave a stone", text: "Mark a view for whoever comes next.", tone: "dark", visual: <img src="/art/stones.webp" alt="" /> },
];

export default function BentoWallDemo(props: Partial<BentoWallProps>) {
  return (
    <div className="px-4 py-14 md:px-8 md:py-20">
      <BentoWall title="A guide that lets you look up" items={items} className="mx-auto max-w-6xl" {...props} />
    </div>
  );
}
