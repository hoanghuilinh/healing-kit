"use client";

import * as React from "react";
import { BookOpenIcon, BoxIcon, ClockIcon, EnvelopeIcon, FlagIcon, MoneyRefundIcon, RobotIcon, SplitIcon, TruckIcon, UserIcon } from "@healing-icons/react";

import { ThenWhat, type ThenWhatKind, type ThenWhatState, type ThenWhatStep, type ThenWhatProps } from "@/components/ui/then-what";

const kinds: ThenWhatKind[] = [
  { id: "start", name: "Something happens", icon: <BoxIcon size={22} />, color: "#d8cdbb", hidden: true },
  { id: "email", name: "Send an email", line: "In your own words", icon: <EnvelopeIcon size={22} />, color: "#8fb2e0" },
  { id: "parcel", name: "Send a parcel", line: "Label and all", icon: <TruckIcon size={22} />, color: "#8fc0a3" },
  { id: "refund", name: "Give the money back", line: "To the card it came from", icon: <MoneyRefundIcon size={22} />, color: "#e98a6b" },
  { id: "read", name: "Read something", line: "And say what it is about", icon: <RobotIcon size={22} />, color: "#d9c7e8" },
  { id: "person", name: "Ask a person", line: "And wait for the answer", icon: <UserIcon size={22} />, color: "#d8cdbb" },
  { id: "wait", name: "Wait a while", line: "An hour, or a week", icon: <ClockIcon size={22} />, color: "#d8cdbb" },
  { id: "note", name: "Write it down", line: "So it is not forgotten", icon: <BookOpenIcon size={22} />, color: "#d9c7e8" },
  { id: "split", name: "It depends", line: "One way or another", icon: <SplitIcon size={22} className="rotate-90" />, color: "#f2bf4e", paths: ["Yes", "No"] },
  { id: "stop", name: "Stop here", line: "Nothing comes after this", icon: <FlagIcon size={22} />, color: "#e98a6b", last: true },
];

const returns: ThenWhatStep[] = [
  { id: "back", kind: "start", title: "A parcel comes back", note: "To the shop, any day" },
  { id: "slip", kind: "read", title: "Read the note inside" },
  {
    id: "why",
    kind: "split",
    title: "What went wrong?",
    paths: [
      { name: "It broke", steps: [{ id: "again", kind: "parcel", title: "Send a new one", note: "Same day, no questions" }] },
      {
        name: "Wrong size",
        steps: [
          { id: "size", kind: "email", title: "Ask which size fits" },
          { id: "swap", kind: "parcel", title: "Send that one" },
        ],
      },
      { name: "Not for me", steps: [{ id: "money", kind: "refund", title: "Give the money back" }] },
    ],
  },
  { id: "book", kind: "note", title: "Put it in the book", note: "What it was, and why" },
];

/** What one parcel goes through. Where it depends, every next one goes a different way. */
const walk = (steps: ThenWhatStep[], turn: number): [string, ThenWhatState][] =>
  steps.flatMap(({ id, paths }) => (paths?.length ? [[id, turn % paths.length] as [string, number], ...walk(paths[turn % paths.length].steps, turn)] : [[id, "done"] as [string, ThenWhatState]]));

export default function ThenWhatDemo(props: Partial<ThenWhatProps>) {
  const [steps, setSteps] = React.useState(returns);
  const [run, setRun] = React.useState({ turn: 0, at: -1 });
  const way = walk(steps, run.turn);
  const going = run.at >= 0;

  React.useEffect(() => {
    if (!going) return;
    const timer = setTimeout(() => setRun(({ turn, at }) => (at > way.length ? { turn: turn + 1, at: -1 } : { turn, at: at + 1 })), run.at >= way.length ? 1600 : 850);
    return () => clearTimeout(timer);
  }, [run.at, going, way.length]);

  return (
    <div className="min-h-svh bg-background p-4 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 className="text-2xl font-semibold tracking-tight">When a parcel comes back</h2>
          <button
            type="button"
            aria-disabled={going}
            onClick={() => !going && setRun({ ...run, at: 0 })}
            className="h-11 rounded-full bg-primary px-5 font-medium text-primary-foreground outline-none hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/60 aria-disabled:bg-secondary aria-disabled:text-secondary-foreground"
          >
            {going ? "On its way" : "Send one through"}
          </button>
        </div>
        <ThenWhat
          kinds={kinds}
          steps={steps}
          onStepsChange={setSteps}
          locked={going}
          run={going ? Object.fromEntries(way.slice(0, run.at + 1).map(([id, state], n) => [id, n === run.at ? "running" : state])) : undefined}
          {...props}
        />
      </div>
    </div>
  );
}
