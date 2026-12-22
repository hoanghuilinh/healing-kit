import { SourceNotes, type SourceNotesProps } from "@/components/ui/source-notes";

const answer = `Yes, bikes travel free on the night ferry to Sundholm, but you need to book the space when you buy your ticket.[1] There are 40 places and they fill up first on Fridays.[2]

Be at gate 3 by 21:40, because cyclists board before the cars.[1][3] The crossing takes seven hours. The café on deck 5 stays open until midnight and takes cards only.[3] It can get windy up there, so bring something warm.`;

const sources = [
  { title: "Traveling with a bike", site: "Sundholm Ferries", url: "https://example.com/bikes", quote: "Bikes are free of charge. Add one to your booking; boarding is from gate 3, ahead of vehicles." },
  { title: "Winter timetable and capacity", site: "Port of Sundholm", url: "https://example.com/timetable", quote: "Bicycle deck: 40 places. Friday departures are usually full a week ahead." },
  { title: "On board the night crossing", site: "Sundholm Ferries", url: "https://example.com/on-board", quote: "Check-in closes at 21:40. The café on deck 5 is open until midnight. We do not take cash." },
];

export default function SourceNotesDemo(props: Partial<SourceNotesProps>) {
  return (
    <div className="flex min-h-svh justify-center p-5 pt-[7svh]">
      <div className="w-full max-w-xl">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight text-balance">Can I take my bike on the night ferry?</h2>
        <SourceNotes text={answer} sources={sources} {...props} />
      </div>
    </div>
  );
}
