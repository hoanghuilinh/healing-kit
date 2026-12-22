"use client";

import * as React from "react";
import { CalendarIcon, PaperPlaneIcon, WalletIcon } from "@healing-icons/react";

import { AskFirst, type AskFirstAnswer, type AskFirstRequest, type AskFirstProps } from "@/components/ui/ask-first";

const requests: AskFirstRequest[] = [
  {
    id: "calendar",
    title: "Look at your Saturday",
    reason: "To find a free hour before the tide turns.",
    icon: <CalendarIcon size={22} />,
    details: [
      { label: "Reads", value: "Titles and times, 26 December" },
      { label: "Changes", value: "Nothing" },
    ],
    always: "reading your calendar",
  },
  {
    id: "mail",
    title: "Send an email to Linus",
    reason: "He walks the sand on Saturdays and asked for a head count.",
    icon: <PaperPlaneIcon size={22} />,
    details: [
      { label: "To", value: "linus@lowtide.example" },
      { label: "Says", value: "Four of us, one dog. We will be at the gate by seven." },
    ],
    always: "sending email to Linus",
  },
  {
    id: "pay",
    title: "Pay for four boots",
    icon: <WalletIcon size={22} />,
    details: [
      { label: "To", value: "Low Tide Walks" },
      { label: "Amount", value: "€36.00, card ending 204" },
    ],
    final: true,
  },
];

export default function AskFirstDemo(props: Partial<AskFirstProps>) {
  const tried = React.useRef(false);
  // Stands in for the real work. The email fails the first time, so you can see it.
  const work = (request: AskFirstRequest, answer: AskFirstAnswer) => {
    if (!answer.allowed) return;
    return new Promise<void>((done, fail) =>
      setTimeout(() => {
        const fails = request.id === "mail" && !tried.current;
        if (fails) tried.current = true;
        (fails ? fail : done)();
      }, 1100),
    );
  };
  return (
    <div className="flex min-h-svh items-center justify-center p-4 md:p-8">
      <AskFirst requests={requests} onAnswer={work} {...props} />
    </div>
  );
}
