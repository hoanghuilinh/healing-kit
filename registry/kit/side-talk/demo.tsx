"use client";

import * as React from "react";

import { SideTalk, type SideTalkComment, type SideTalkProps } from "@/components/ui/side-talk";

const HOUR = 3_600_000;
const now = Date.UTC(2027, 3, 14, 15, 20);

const start: SideTalkComment[] = [
  {
    id: "ines",
    name: "Ines Wirth",
    at: now - 74 * HOUR,
    text: "A garden, please. Not a pretty one, one with beans. My kitchen looks right at it, and I would water it in exchange for tomatoes.",
    likes: 14,
    replies: [
      {
        id: "tomas",
        name: "Tomas Reyl",
        at: now - 70 * HOUR,
        text: "The ground is mostly rubble. We dug a hole there in spring and hit bricks after a hand's width.",
        likes: 5,
        replies: [
          { id: "ines-2", name: "Ines Wirth", at: now - 69 * HOUR, text: "Raised beds, then. I still have the wood from the old stage.", likes: 3 },
          {
            id: "mai",
            name: "Mai Sato",
            at: now - 9 * HOUR,
            text: "My brother built twelve of those for the school. I can ask him what it took.",
            likes: 2,
            replies: [{ id: "tomas-2", name: "Tomas Reyl", at: now - 7 * HOUR, text: "Please do. And ask him about the snails." }],
          },
        ],
      },
      { id: "ravi", name: "Ravi Nair", at: now - 51 * HOUR, text: "Who waters it in August, when everybody is away?", likes: 9 },
    ],
  },
  {
    id: "linus",
    name: "Linus Oder",
    at: now - 72 * HOUR,
    text: "Somewhere to sit in the shade. Three benches and one big tree, that is all.",
    likes: 21,
    liked: true,
    replies: [
      { id: "ana", name: "Ana Reis", at: now - 71 * HOUR, text: "The tree takes thirty years.", likes: 6 },
      { id: "linus-2", name: "Linus Oder", at: now - 71 * HOUR, text: "Then we should start on Monday.", likes: 18 },
    ],
  },
  {
    id: "joon",
    name: "Joon Park",
    at: now - 48 * HOUR,
    text: "Paint the back wall white and we have a cinema from June to September.",
    likes: 17,
    replies: [{ id: "hanh", name: "Hanh Ly", at: now - 6 * HOUR, text: "I have the projector from the old school. It is loud, but it works.", likes: 4 }],
  },
  { id: "tove", name: "Tove Berg", at: now - 5 * HOUR, text: "Whatever it is, please put a light there. I walk past it at six in the morning.", likes: 1 },
];

/** The same list, with one comment changed. */
const change = (list: SideTalkComment[], id: string, how: (one: SideTalkComment) => SideTalkComment): SideTalkComment[] => list.map((one) => (one.id === id ? how(one) : one.replies ? { ...one, replies: change(one.replies, id, how) } : one));

export default function SideTalkDemo(props: Partial<SideTalkProps>) {
  const [comments, setComments] = React.useState(start);
  const send = (text: string, to: string | null) => {
    const mine = { id: crypto.randomUUID(), name: "You", at: now, text };
    setComments((all) => (to ? change(all, to, (one) => ({ ...one, replies: [...(one.replies ?? []), mine] })) : [...all, mine]));
  };
  const like = (id: string) => setComments((all) => change(all, id, (one) => ({ ...one, liked: !one.liked, likes: (one.likes ?? 0) + (one.liked ? -1 : 1) })));

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
      <p className="text-muted-foreground sm:px-4">What should we do with the empty lot on Cooper Street?</p>
      <SideTalk comments={comments} onSend={send} onLike={like} me="You" since={now - 24 * HOUR} moment={now} defaultOpen="ines" className="mt-1" {...props} />
    </div>
  );
}
