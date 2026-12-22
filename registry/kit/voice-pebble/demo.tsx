"use client";

import * as React from "react";

import { VoicePebble, type VoiceState, type VoicePebbleProps } from "@/components/ui/voice-pebble";

// A made-up voice, so the demo never asks for your microphone. In your app: const mic = useMicLevel(state === "listening").
const voice = (words: number) => {
  const t = performance.now() / 1000;
  const word = Math.max(0, Math.sin(t * words) + 0.35);
  const phrase = Math.max(0, Math.min(1, 1.4 * Math.sin(t * 1.1) + 1));
  return Math.min(1, word * phrase * (0.55 + 0.25 * Math.sin(t * 23)));
};

const next: Record<VoiceState, VoiceState> = { idle: "listening", listening: "thinking", thinking: "speaking", speaking: "idle" };
const stay: Partial<Record<VoiceState, number>> = { listening: 5200, thinking: 2600, speaking: 6500 };
const said: Record<VoiceState, [string, string]> = {
  idle: ["Ready when you are", "Press the stone and talk."],
  listening: ["Listening", "“How long do I boil an egg if I like it soft?”"],
  thinking: ["Thinking", "Looking at soft, medium and hard."],
  speaking: ["Answering", "Six minutes from boiling, then straight into cold water."],
};

export default function VoicePebbleDemo(props: Partial<VoicePebbleProps>) {
  const [state, setState] = React.useState<VoiceState>("listening");
  React.useEffect(() => {
    if (!stay[state] || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setState(next[state]), stay[state]);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-2 p-5 text-center">
      <VoicePebble state={state} level={() => voice(state === "listening" ? 9 : 7)} size={300} onClick={() => setState(state === "thinking" ? "idle" : next[state])} className="text-[#0d5c4d] dark:text-[#8fe0cb]" {...props} />
      <div aria-live="polite" className="h-20 max-w-sm">
        <p className="text-lg font-semibold">{said[state][0]}</p>
        <p className="mt-1 text-pretty text-muted-foreground">{said[state][1]}</p>
      </div>
    </div>
  );
}
