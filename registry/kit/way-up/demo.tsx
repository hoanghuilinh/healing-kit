"use client";

import * as React from "react";

import { WayUp, type WayUpProps } from "@/components/ui/way-up";

const parts = [
  ["Start with the moon", "The sea moves because the moon asks it to. When the sun pulls the same way, twice a month, the water climbs higher and falls lower than usual. Those are the spring tides, and they have nothing to do with spring. In the weeks between, sun and moon argue, and the difference between high and low is small.", "So before you open the table, look up. A full moon or no moon at all means long walks at low water and wet shoes at high. A half moon means you can be careless."],
  ["Find your harbor", "Every table belongs to one place. The one for the next town may be forty minutes off, and forty minutes is the difference between a sandbank and an island. If your bay is not listed, there will be a line at the bottom telling you what to add.", "Write that number on the cover, in ink. You will look for it every morning for the rest of the week."],
  ["Read across, not down", "Each day has four times: two highs and two lows, about six hours and a bit apart. Next to them are heights in meters, measured from a line so low that the sea almost never reaches it. A low of 0.3 is a good day for looking under rocks. A low of 1.9 is a good day for a book.", "The times slide by about fifty minutes a day. If it was low at nine today, it will be low at ten tomorrow, more or less. After a week you will feel it without looking."],
  ["The rule of twelfths", "Water does not rise evenly. In the first hour it comes up one twelfth of the way, in the second two, in the third and fourth three each. Then it slows again. The middle two hours do half the work.", "This is why people are surprised. They sit on the sand for an hour, nothing happens, and then the sea is at the picnic."],
  ["Trust the wind more", "The table does not know about today. A strong wind from the sea can hold the water in the bay and add half a meter. High pressure pushes it down, a storm lets it up. The printed number is a promise made a year ago by somebody who could not see the clouds.", "If the wall by the pier is darker than the table says it should be, believe the wall."],
  ["Leave before you must", "Go out with the falling tide and turn around at low water, not after. Channels fill from behind. The way back is always wetter than the way out, and it is never shorter.", "Then sit somewhere dry and watch it come in. It takes six hours, it costs nothing, and nobody has ever regretted it."],
];

export default function WayUpDemo(props: Partial<WayUpProps>) {
  const story = React.useRef<HTMLElement>(null);

  return (
    <div>
      <article ref={story} className="mx-auto max-w-2xl px-6 pt-16 pb-24">
        <h2 className="text-5xl font-semibold tracking-tight text-balance sm:text-6xl">How to read a tide table</h2>
        <p className="mt-6 text-xl leading-relaxed text-muted-foreground">It looks like a page of phone numbers. It is really a letter from the moon, and you only need five minutes to learn the handwriting.</p>
        <img src="/art/tide.webp" alt="The sea at low sun, with a strip of sand" className="mt-10 aspect-video w-full rounded-3xl object-cover" />
        {parts.map(([title, ...lines]) => (
          <section key={title} className="mt-14">
            <h3 className="text-2xl font-semibold tracking-tight">{title}</h3>
            {lines.map((line) => (
              <p key={line} className="mt-4 text-lg leading-relaxed">
                {line}
              </p>
            ))}
          </section>
        ))}
      </article>
      <WayUp target={story} {...props} />
    </div>
  );
}
