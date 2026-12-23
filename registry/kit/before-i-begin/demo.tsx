"use client";

import { BeforeIBegin, type Guess, type BeforeIBeginProps } from "@/components/ui/before-i-begin";

const PLAN = "So that is two days in Lisbon for {who}, mostly for {what}. I will keep everything {near}, spend {money}, and {evenings}.";

const GUESSES: Record<string, Guess> = {
  who: { ask: "Who is going?", options: ["the two of you", "the two of you and a child", "a group of friends"], sure: true },
  what: { ask: "What is the trip for?", why: "It decides what each day is built around.", options: ["the food", "the music", "the sea", "a bit of everything"] },
  near: {
    ask: "How far do you like to go?",
    why: "The city is all hills.",
    options: [
      { label: "within a walk", note: "Twenty minutes at most, few climbs" },
      { label: "a tram ride away", note: "Two trips a day" },
      { label: "anywhere in the city", note: "Day passes for both of you" },
    ],
  },
  money: { ask: "What can a day cost?", why: "For the two of you, without the hotel.", options: ["about €90 a day", "about €150 a day", "whatever it takes"] },
  evenings: { ask: "What about the evenings?", options: ["leave the evenings open", "book a table for both nights"] },
};

const DAYS: Record<string, string[]> = {
  "the food": ["Custard tarts while they are still warm, then the market hall before the lunch line forms.", "Grilled fish by the river, and the long way home to earn dessert."],
  "the music": ["Record shops in the morning. Fado after ten, in a room with nine tables.", "An organ recital at noon, then nothing at all."],
  "the sea": ["The early train to the beach, and back before the heat.", "The ferry across the river, just to sit outside."],
};

export default function BeforeIBeginDemo(props: Partial<BeforeIBeginProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-2xl content-center gap-8 bg-background p-5 sm:p-8">
      <p className="max-w-80 justify-self-end rounded-3xl rounded-br-lg bg-secondary px-5 py-3">Can you plan us a weekend in Lisbon?</p>
      <BeforeIBegin
        plan={PLAN}
        guesses={GUESSES}
        outlook={({ evenings, near }) => `About ${near === "within a walk" ? 2 : 3} minutes. I will look up opening hours${evenings.startsWith("book") ? " and call two restaurants" : ", and book nothing"}.`}
        {...props}
      >
        {({ what }) => (
          <dl className="mt-6 grid gap-4 text-lg">
            {["Saturday", "Sunday"].map((day, i) => (
              <div key={day}>
                <dt className="font-semibold">{day}</dt>
                <dd className="text-pretty">{(DAYS[what] ?? ["Tarts first, then the castle hill before the tour groups.", "The ferry in the morning, fado at night."])[i]}</dd>
              </div>
            ))}
          </dl>
        )}
      </BeforeIBegin>
    </div>
  );
}
