"use client";

import { FeedingTime, type FeedingTimeProps } from "@/components/ui/feeding-time";

export default function FeedingTimeDemo(props: Partial<FeedingTimeProps>) {
  return (
    <FeedingTime {...props}>
      {(feed) => (
        <div className="flex min-h-svh flex-col justify-end gap-5 p-6 select-none sm:p-10">
          <h2 className="max-w-[11ch] text-5xl leading-none font-semibold tracking-tight text-balance sm:text-7xl">They have already seen you.</h2>
          <p className="max-w-sm text-lg text-pretty text-white/85">Tap the water to drop some food in. Lunch for the rest of us starts at noon.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href="#table" className="flex h-12 items-center rounded-full bg-white px-6 font-medium text-[#12302b] outline-none hover:bg-white/90 focus-visible:ring-3 focus-visible:ring-white/50">
              Book a table
            </a>
            <button type="button" onClick={feed} className="h-12 rounded-full px-5 font-medium outline-none hover:bg-white/12 focus-visible:ring-3 focus-visible:ring-white/50">
              Feed the fish
            </button>
          </div>
        </div>
      )}
    </FeedingTime>
  );
}
