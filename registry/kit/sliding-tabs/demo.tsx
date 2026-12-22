import { BedDoubleIcon, CoffeeIcon, MapIcon, UmbrellaBeachIcon } from "@healing-icons/react";

import { SlidingTabs, type SlidingTabsProps } from "@/components/ui/sliding-tabs";

const pane = (title: string, text: string, art: string) => (
  <div className="grid gap-6 sm:grid-cols-[14rem_1fr] sm:items-center">
    <img src={art} alt="" className="aspect-4/3 w-full rounded-2xl object-cover sm:aspect-square" />
    <div>
      <h2 className="text-2xl font-semibold tracking-tight text-balance">{title}</h2>
      <p className="mt-2 max-w-sm text-muted-foreground">{text}</p>
    </div>
  </div>
);

const items = [
  { value: "stay", label: "Stay", icon: <BedDoubleIcon size={17} />, content: pane("Nine rooms above the tide line", "Every room faces east. The curtains are thin on purpose, so the sea wakes you before the phone does.", "/art/tide.webp") },
  { value: "eat", label: "Breakfast", icon: <CoffeeIcon size={17} />, content: pane("Coffee until eleven", "Drip coffee from Buôn Ma Thuột, bread from the lane behind us, and eggs any way you like them.", "/art/cup.webp") },
  { value: "swim", label: "The beach", icon: <UmbrellaBeachIcon size={17} />, content: pane("Forty steps to the sand", "Boards and towels are by the door. The water is calm from March to August.", "/art/dunes.webp") },
  { value: "find", label: "Getting here", icon: <MapIcon size={17} />, content: pane("Half an hour from the station", "Tell us your train and Phúc will be there with the van. It is part of the price.", "/art/ridges.webp") },
];

export default function SlidingTabsDemo(props: Partial<SlidingTabsProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-5">
      <SlidingTabs items={items} className="max-w-2xl" aria-label="About the house" {...props} />
    </div>
  );
}
