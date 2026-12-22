"use client";

import * as React from "react";

import { LandingPage, type LandingPageProps } from "@/components/ui/landing-page";

const stories = [
  { from: "The Long Tide", title: "The harbour is coming back to life, one oyster at a time", text: "Volunteers have returned two million oysters to the bay since spring. The water is clear enough to see your feet again, which nobody under forty remembers.", more: "The next count is in October. Bring boots." },
  { from: "Small Kitchens", title: "Salt your beans early", text: "The old rule was wrong. Salt in the soaking water makes them softer and keeps the skins whole.", more: "Two teaspoons for a litre, the night before." },
  { from: "Desk Notes", title: "Nobody misses the Monday meeting", text: "A team of thirty dropped it for six weeks. One person asked for it back, for the pastries.", more: "They kept the pastries." },
  { from: "Slow Rail", title: "Night trains return to the coast", text: "Four beds to a cabin, breakfast at six, and no announcements after ten.", more: "Tickets open on the first of the month." },
  { from: "The Long Tide", title: "Why gulls stand on one leg", text: "It keeps the other one warm. That is the whole story, and it is a good one.", more: "They swap about every ten minutes." },
  { from: "Desk Notes", title: "A case for the paper list", text: "You can see all of it, and it never lights up. Crossing out still feels better than any animation.", more: "The writer has used one notebook since 2019." },
];
const letters = [...new Set(stories.map((story) => story.from))];
const lengths = [
  { minutes: 2, count: 3 },
  { minutes: 5, count: 5 },
  { minutes: 9, count: 6 },
];

// The product in the hero: choose your reading, and the page sets itself again.
function MorningPage() {
  const name = React.useId();
  const [minutes, setMinutes] = React.useState(5);
  const [off, setOff] = React.useState<string[]>([]);
  const page = stories.filter((story) => !off.includes(story.from)).slice(0, lengths.find((length) => length.minutes === minutes)!.count);
  const [lead, ...rest] = page;
  const choice = "flex min-h-11 cursor-pointer items-center rounded-full border border-white/45 px-4 text-white has-checked:border-white has-checked:bg-white has-checked:text-[#7d2c17] has-focus-visible:ring-3 has-focus-visible:ring-white/70";

  return (
    <div className="relative isolate overflow-hidden bg-[#b8472a] px-5 py-12 md:px-10 md:py-20">
      {/* Window light on the table. */}
      <div aria-hidden className="absolute -top-1/4 left-[24%] -z-10 grid h-[150%] w-[58rem] -skew-x-[24deg] grid-cols-3 gap-7 opacity-30 blur-md">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="bg-[#ffc987]" />
        ))}
      </div>
      <div className="mx-auto grid max-w-7xl items-center gap-x-16 gap-y-10 md:px-0 lg:grid-cols-[19rem_1fr]">
        <div className="space-y-8 text-white">
          <fieldset>
            <legend className="mb-3 text-lg font-medium">How long is your coffee?</legend>
            <div className="flex flex-wrap gap-2">
              {lengths.map((length) => (
                <label key={length.minutes} className={choice}>
                  <input type="radio" name={name} className="sr-only" checked={minutes === length.minutes} onChange={() => setMinutes(length.minutes)} />
                  {length.minutes} min
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-3 text-lg font-medium">Who gets a place on the page?</legend>
            <div className="flex flex-wrap gap-2">
              {letters.map((letter) => (
                <label key={letter} className={choice}>
                  <input type="checkbox" className="sr-only" checked={!off.includes(letter)} onChange={() => setOff((old) => (old.includes(letter) ? old.filter((item) => item !== letter) : [...old, letter]))} />
                  {letter}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <article aria-label="Your page for today" className="mx-auto min-h-[37rem] w-full max-w-3xl bg-[#f7f2e6] p-6 font-serif text-[#211d18] shadow-[0_1px_1px_#0003,0_30px_60px_-20px_#3b0f0499] md:rotate-[1.2deg] md:p-10">
          <div className="flex items-baseline justify-between border-b-2 border-current pb-3">
            <p className="text-2xl font-bold tracking-tight md:text-3xl">The Doormat</p>
            <p className="text-sm">Tuesday, {minutes} minutes</p>
          </div>
          {lead ? (
            <div key={page.map((story) => story.title).join()} className="transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0">
              <h2 className={minutes === 2 ? "mt-6 text-4xl leading-[1.05] font-bold tracking-tight text-balance md:text-6xl" : "mt-6 text-3xl leading-[1.08] font-bold tracking-tight text-balance md:text-5xl"}>{lead.title}</h2>
              <p className="mt-4 max-w-xl text-lg leading-snug">
                {lead.text} {minutes > 2 && lead.more}
              </p>
              <p className="mt-2 text-sm italic">{lead.from}</p>
              <div className="mt-6 gap-8 border-t border-current/30 pt-5 sm:columns-2">
                {rest.map((story) => (
                  <div key={story.title} className="mb-6 break-inside-avoid">
                    <h3 className="text-xl leading-tight font-bold text-balance">{story.title}</h3>
                    <p className="mt-1.5 text-base leading-snug">
                      {story.text} {minutes > 5 && story.more}
                    </p>
                    <p className="mt-1.5 text-sm italic">{story.from}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-24 text-center text-2xl italic">A blank page. Enjoy the quiet.</p>
          )}
        </article>
      </div>
    </div>
  );
}

export default function LandingPageDemo(props: Partial<LandingPageProps>) {
  return (
    <LandingPage
      brand="Doormat"
      links={[
        { label: "How it works", href: "#how" },
        { label: "Price", href: "#price" },
        { label: "Questions", href: "#questions" },
      ]}
      title="All your newsletters, on one page, at seven"
      text="Doormat reads them overnight and leaves you a single page with a last line. When you reach it, you are done."
      action="Get tomorrow's page"
      href="#start"
      note="Free for five newsletters. No card."
      demo={<MorningPage />}
      steps={[
        { title: "Point them at us", text: "You get your own address. Use it for newsletters, and they stop landing between your bills." },
        { title: "We cut, never rewrite", text: "Every sentence on your page was written by the person whose name is under it. We only choose which ones." },
        { title: "It ends", text: "Tell us how long your coffee lasts. The page stops there, and nothing waits behind it." },
      ]}
      belief="You signed up for these because someone writes well. Then they became a number in a red circle. We think good writing deserves a table, a cup and a quarter of an hour."
      pricing={{
        title: "Pay for what you read",
        text: "Count the newsletters you would miss.",
        unit: ["newsletter", "newsletters"],
        stops: [1, 3, 5, 10, 20, 40, 80],
        defaultStop: 3,
        plans: [
          { name: "Doorstep", text: "For a handful of favorites.", base: 0, max: 5, points: ["One page every morning", "Your own address", "The originals, kept for a month"], action: "Start for free", href: "#start" },
          { name: "Hallway", text: "For people who subscribe to everything.", base: 5, max: 40, points: ["Pages by topic", "Weekend edition with the long reads", "The originals, kept for good"], action: "Try it for a month", href: "#start" },
          { name: "Letterbox", text: "Printed, folded and in your actual letterbox.", base: 19, points: ["Everything in Hallway", "A paper edition each Saturday", "No limit on newsletters"], action: "Get it on paper", href: "#start" },
        ],
      }}
      questions={[
        { question: "Do writers know I read them here?", answer: "Yes. Each one gets an open and your name if you allow it, so nobody loses a reader by being on your page." },
        { question: "What if you cut the best part?", answer: "The full letter is one tap under every story. If you open the same writer often, we start leaving more of them in." },
        { question: "Can I read it on paper?", answer: "The page prints on one sheet, both sides. On Letterbox we print it for you and post it on Thursday." },
        { question: "What happens to my mail?", answer: "We only see what is sent to your Doormat address. Close the account and all of it is gone the same day." },
      ]}
      closing="Tomorrow at seven, one page"
      {...props}
    />
  );
}
