"use client";

import * as React from "react";

import { LendAnEar, type LendAnEarMessage, type LendAnEarProps } from "@/components/ui/lend-an-ear";

const team = [
  { name: "Marta", timeZone: "Europe/Lisbon", hours: "9:00-18:00" },
  { name: "Jonah", timeZone: "America/Halifax", hours: "8:30-17:00" },
  { name: "Aiko", timeZone: "Asia/Tokyo", hours: "9:00-18:00" },
];
const answers = [
  { question: "How long does a letter take?", words: "late slow arrive arrived days delivery waiting", answer: "Two to four days, because we print it in the country it goes to. To an island, count one more." },
  { question: "Can I change it after I sent it?", words: "edit mistake typo wrong correct cancel stop", answer: "Until it is printed, yes. That happens at noon, on the clock of the place it goes to. Open the letter and press Edit." },
  { question: "What if the address is wrong?", words: "moved house returned back unknown", answer: "Then it comes back to us, and we write to you. Sending it again costs nothing." },
  { question: "Which stamps do you use?", words: "stamp choose picture", answer: "Whatever the post office has that week. If you want a certain one, say so in the note to the printer." },
];

export default function LendAnEarDemo(props: Partial<LendAnEarProps>) {
  const [messages, setMessages] = React.useState<LendAnEarMessage[]>([]);
  const [typing, setTyping] = React.useState<string | null>(null);
  const waits = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  React.useEffect(() => {
    const all = waits.current;
    return () => all.forEach(clearTimeout);
  }, []);

  const add = (from: string, text: string) => setMessages((all) => [...all, { id: String(all.length), from, text, at: Date.now() }]);
  const send = (text: string, here: string[]) => {
    add("you", text);
    if (!here.length) return;
    waits.current.push(
      setTimeout(() => setTyping(here[0]), 900),
      setTimeout(() => {
        setTyping(null);
        add(here[0], messages.length ? "Yes, no problem. I put a note on it." : "Hi! I just went to look. Your letter is on the table by the door, and it leaves with the post at three.");
      }, 3600),
    );
  };

  return (
    <div className="min-h-svh p-6 sm:p-10">
      <div className="max-w-xs">
        <img src="/art/ridges.webp" alt="" className="aspect-3/2 w-full rounded-xl object-cover" />
        <h2 className="mt-6 text-2xl font-semibold tracking-tight">Your letter to Sigrid</h2>
        <p className="mt-2 text-pretty text-muted-foreground">Two pages and a picture of the hills. Printed this morning, and out with the next post.</p>
      </div>
      <LendAnEar team={team} answers={answers} messages={messages} typing={typing} onSend={send} onEmail={() => {}} defaultOpen {...props} />
    </div>
  );
}
