import { ArrowUpRightIcon, ClockIcon, PinIcon } from "@healing-icons/react";

import { PeekSheet, type PeekSheetProps } from "@/components/ui/peek-sheet";

const days = [
  ["Friday", "Meet at the pier at 15:00. Boat over, swim before dinner."],
  ["Saturday", "Walk the north path, four hours with stops. Lunch is packed."],
  ["Sunday", "Late breakfast, then the noon boat back."],
];

export default function PeekSheetDemo(props: Partial<PeekSheetProps>) {
  return (
    <div className="relative flex min-h-svh items-end bg-[url(/art/tide.webp)] bg-cover bg-center p-6 md:items-center md:justify-center md:p-10">
      <div className="absolute inset-0 bg-linear-to-t from-black/50 to-transparent" />
      <PeekSheet
        trigger={
          <button type="button" className="relative flex w-full max-w-md items-center gap-4 rounded-3xl bg-card p-3 text-left text-card-foreground shadow-xl outline-none focus-visible:ring-4 focus-visible:ring-white">
            <img src="/art/stones.webp" alt="" className="size-20 rounded-2xl object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold">Stone Island weekend</span>
              <span className="block text-sm text-muted-foreground">Three days, 12 people, June 12</span>
            </span>
            <ArrowUpRightIcon size={20} className="mr-2" />
          </button>
        }
        media={<img src="/art/stones.webp" alt="Flat stones stacked by the water" />}
        title="Stone Island weekend"
        description="Three days with Lan, who grew up on the island and knows where the path floods."
        footer={
          <button type="button" className="h-12 w-full rounded-full bg-primary font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            Save a place, $180
          </button>
        }
        {...props}
      >
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <li className="flex items-center gap-2">
            <ClockIcon size={16} /> June 12 to 14
          </li>
          <li className="flex items-center gap-2">
            <PinIcon size={16} /> Pier 2, Cẩm Phả
          </li>
        </ul>
        <dl className="mt-7">
          {days.map(([day, plan]) => (
            <div key={day} className="border-t py-4">
              <dt className="font-medium">{day}</dt>
              <dd className="mt-1 text-muted-foreground">{plan}</dd>
            </div>
          ))}
        </dl>
      </PeekSheet>
    </div>
  );
}
