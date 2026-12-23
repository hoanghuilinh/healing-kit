"use client";

import { WhoSaidWhat, type SpokenLine, type WhoSaidWhatProps } from "@/components/ui/who-said-what";

const PEOPLE = [{ name: "Ama" }, { name: "Jonas" }, { name: "Mika" }];

const LINES: SpokenLine[] = [
  { who: "Ama", at: 0.4, until: 5.2, text: "Right, the only thing on the list today is Mondays. Do we keep opening on them?" },
  { who: "Jonas", at: 5.6, until: 10.6, text: "Last Monday I sold two coffees before noon, and one of them was to me." },
  { who: "Mika", at: 10.9, until: 15.8, text: "The oven is on every Monday anyway. Dough does not know what day it is." },
  { who: "Ama", at: 16.4, until: 21.6, text: "So the lights are on, the oven is on, and the door is the only thing we would close." },
  { who: "Jonas", at: 22, until: 27.6, text: "Then keep the door shut until noon. I do the books in the morning, and nobody rings the bell." },
  { who: "Mika", at: 27.8, until: 29.6, text: "And I get the big table back." },
  { who: "Ama", at: 30.2, until: 34, text: "All right. From July we open at noon on Mondays.", mark: "Decision" },
  { who: "Jonas", at: 34.4, until: 38.6, text: "I will change the hours online and on the door by Friday.", mark: "To do" },
  { who: "Mika", at: 38.9, until: 43.8, text: "Can we tell the chess table first? They have been here every Monday since we opened." },
  { who: "Ama", at: 44.4, until: 49.8, text: "Good point. Whoever comes in this Monday hears it from one of us, with a bun.", mark: "Decision" },
  { who: "Jonas", at: 50, until: 51.6, text: "I would come in for that." },
  { who: "Mika", at: 51.9, until: 56.8, text: "Then I bake forty by Monday, and somebody else eats the ugly ones.", mark: "To do" },
  { who: "Ama", at: 57.2, until: 61.4, text: "That one we do not write down. We are done, and it took a minute." },
];

export default function WhoSaidWhatDemo(props: Partial<WhoSaidWhatProps>) {
  return (
    <div className="grid min-h-svh content-center bg-background p-5 sm:p-8">
      <WhoSaidWhat aria-label="Monday meeting" src="/art/monday-meeting.mp3" length={62} heading="Should we open on Mondays?" people={PEOPLE} lines={LINES} {...props} />
    </div>
  );
}
