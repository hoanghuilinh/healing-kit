"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "@healing-icons/react";

import { InOtherWords, type InOtherWordsProps } from "@/components/ui/in-other-words";

const NOTE = [
  [
    "Dear neighbor, I am writing about the music on Tuesday night, which could be heard in my kitchen until a quarter past one. I would be grateful if you could turn it down after eleven. Thank you for your understanding.",
    "Hello from downstairs. The music on Tuesday night could be heard in my kitchen until a quarter past one. Could you turn it down after eleven? I would really appreciate it. Thank you.",
    "Hi, it’s me from downstairs! I heard the music on Tuesday night, all of it, in my kitchen, until a quarter past one. Great trumpet, by the way. Could you turn it down after eleven? I will bring you a cake.",
  ],
  [
    "Dear neighbor, the music on Tuesday night could be heard until a quarter past one. Please turn it down after eleven. Thank you.",
    "Hello from downstairs. On Tuesday night I heard the music until a quarter past one. Could you turn it down after eleven?",
    "Hi from downstairs! Great trumpet on Tuesday night. Could you turn it down after eleven? I will bring cake.",
  ],
  ["Please turn the music down after eleven. Thank you.", "Could you turn the music down after eleven?", "Great trumpet! Could you turn it down after eleven?"],
];

export default function InOtherWordsDemo(props: Partial<InOtherWordsProps>) {
  const text = React.useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const later = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(later);
  }, [copied]);

  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,54rem)] content-center justify-center gap-6 p-5">
      <h2 className="text-2xl font-semibold tracking-tight">A note for upstairs</h2>
      <InOtherWords ref={text} versions={NOTE} {...props}>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(text.current!.querySelector("[aria-live]")!.textContent!);
            setCopied(true);
          }}
          className="flex h-10 items-center gap-2 rounded-lg bg-primary px-4 font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {copied ? <CheckIcon className="size-4.5" /> : <CopyIcon className="size-4.5" />}
          {copied ? "Copied" : "Copy this one"}
        </button>
      </InOtherWords>
    </div>
  );
}
