"use client";

import * as React from "react";
import { ArrowUpIcon } from "@healing-icons/react";

import { LongTalk, type TalkMessage, type LongTalkProps } from "@/components/ui/long-talk";

const start: TalkMessage[] = [
  { id: "1", from: "you", content: "My sourdough comes out flat. What am I doing wrong?" },
  { id: "2", from: "them", content: "Most flat loaves are either under-proofed or shaped too loosely. Press the dough with a wet finger before it goes in: if the dent springs back at once, it needs more time. If it stays for good, it has had too much. You want it to come back slowly, and not all the way." },
  { id: "3", from: "you", content: "It springs back right away. How much longer?" },
  { id: "4", from: "them", content: "Then it is young. In a kitchen at 21 degrees, give it another hour and test again every twenty minutes. In winter it can take twice as long. Go by the dent and the bubbles at the edge, not by the clock on the recipe." },
  { id: "5", from: "you", content: "Can I leave it in the fridge overnight instead?" },
  { id: "6", from: "them", content: "Yes, and it often tastes better. Shape it first, put it in a floured basket, cover it, and leave it for eight to fourteen hours. Bake it straight from the cold. Cold dough holds its shape while you score it, so you also get a cleaner cut and a taller loaf." },
];
const replies = [
  "Good question. Heat the pot for a full half hour, longer than feels right. The first ten minutes of steam decide how far the loaf can open, and a pot that is only warm lets the crust set too early.\n\nKeep the lid on for twenty minutes, then take it off and let the color come.",
  "I would change one thing at a time. Keep the flour and the timing the same, and only add ten grams of water. Write down what the dough felt like, because next week you will not remember.\n\nIf it spreads on the board, go back five.",
];

export default function LongTalkDemo(props: Partial<LongTalkProps>) {
  const [messages, setMessages] = React.useState(start);
  const [text, setText] = React.useState("How hot should the pot be?");
  const [left, setLeft] = React.useState<string[]>([]);
  const busy = left.length > 0;

  React.useEffect(() => {
    if (!left.length) return;
    const wait = setTimeout(() => {
      setMessages((all) => [...all.slice(0, -1), { ...all.at(-1)!, content: `${all.at(-1)!.content}${left[0]}` }]);
      setLeft(left.slice(1));
    }, 55);
    return () => clearTimeout(wait);
  }, [left]);

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    if (!text.trim() || busy) return;
    const turn = messages.length;
    setMessages([...messages, { id: String(turn + 1), from: "you", content: text.trim() }, { id: String(turn + 2), from: "them", content: "" }]);
    setLeft(replies[(turn / 2 - 3) % replies.length].match(/\S+\s*/g)!);
    setText("");
  };

  return (
    <div className="mx-auto h-svh max-w-2xl whitespace-pre-line">
      <LongTalk messages={messages} busy={busy} label="Bread questions" {...props}>
        <form onSubmit={send} className="flex gap-2 px-4 pt-1 pb-4">
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="Ask about bread"
            placeholder="Ask about bread"
            className="h-12 min-w-0 flex-1 rounded-full border bg-background px-5 outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <button type="submit" aria-label="Send" disabled={busy || !text.trim()} className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40">
            <ArrowUpIcon size={20} />
          </button>
        </form>
      </LongTalk>
    </div>
  );
}
