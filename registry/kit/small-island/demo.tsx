"use client";

import * as React from "react";
import { CloudUploadIcon, EggIcon, MediaPauseIcon, MediaPlayIcon, PlusIcon, StopwatchIcon, XmarkIcon } from "@healing-icons/react";

import { SmallIsland, type IslandActivity, type SmallIslandProps } from "@/components/ui/small-island";

type Timer = { until: number; whole: number; left?: number };
const kinds = {
  eggs: { title: "Soft eggs", icon: <EggIcon />, color: "#ffb340", seconds: 390 },
  noodles: { title: "Noodles on ice", icon: <StopwatchIcon />, color: "#5cc8ff", seconds: 120 },
};
type Kind = keyof typeof kinds;
const show = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function SmallIslandDemo(props: Partial<SmallIslandProps>) {
  const [timers, setTimers] = React.useState<Partial<Record<Kind, Timer>>>({});
  const [sent, setSent] = React.useState<number | null>(null);
  const [now, setNow] = React.useState(0);

  React.useEffect(() => {
    // The eggs went in a moment ago.
    const start = () => {
      setNow(Date.now());
      setTimers({ eggs: { until: Date.now() + 372_000, whole: 390 } });
    };
    const first = setTimeout(start, 250);
    const tick = setInterval(() => {
      setNow(Date.now());
      setSent((share) => (share === null || share >= 1.4 ? null : share + 0.02));
    }, 250);
    return () => {
      clearTimeout(first);
      clearInterval(tick);
    };
  }, []);

  const change = (kind: Kind, timer?: Timer) => setTimers((all) => Object.fromEntries(Object.entries({ ...all, [kind]: timer }).filter(([, one]) => one)));
  const activities: IslandActivity[] = (Object.entries(timers) as [Kind, Timer][]).map(([kind, timer]) => {
    const { title, icon, color } = kinds[kind];
    const left = timer.left ?? Math.max(0, Math.ceil((timer.until - now) / 1000));
    const paused = timer.left !== undefined;
    return {
      id: kind,
      icon,
      color,
      title: left ? title : `${title}: ready`,
      note: !left ? "Take them out" : paused ? "On hold" : "Step by step, no rush",
      value: show(left),
      progress: left / timer.whole,
      actions: [
        paused
          ? { label: "Go on", icon: <MediaPlayIcon size={16} />, onClick: () => change(kind, { until: Date.now() + left * 1000, whole: timer.whole }) }
          : { label: "Hold", icon: <MediaPauseIcon size={16} />, onClick: () => change(kind, { ...timer, left }) },
        { label: "1 minute", icon: <PlusIcon size={16} />, onClick: () => change(kind, { until: timer.until + 60_000, whole: timer.whole + 60, left: paused ? left + 60 : undefined }) },
        { label: "Stop", icon: <XmarkIcon size={16} />, onClick: () => change(kind) },
      ],
    };
  });
  if (sent !== null) activities.push({ id: "photo", icon: <CloudUploadIcon />, color: "#7ee08a", title: sent < 1 ? "Sending the photo" : "They have seen it", note: "To the dinner group", value: `${Math.min(100, Math.round(sent * 100))}%`, progress: sent, actions: [{ label: "Do not send it", onClick: () => setSent(null) }] });

  const begin = (kind: Kind) => change(kind, { until: Date.now() + kinds[kind].seconds * 1000, whole: kinds[kind].seconds });
  const steps = [
    { text: "Eggs into boiling water. Six and a half minutes, not seven.", button: "Start 6:30", busy: Boolean(timers.eggs), go: () => begin("eggs") },
    { text: "Rinse the noodles and leave them on ice.", button: "Start 2:00", busy: Boolean(timers.noodles), go: () => begin("noodles") },
    { text: "Broth, noodles, half an egg. Take a photo before it is gone.", button: "Send the photo", busy: sent !== null, go: () => setSent(0) },
  ];

  return (
    <div className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center px-6 pt-40 pb-8">
      <SmallIsland activities={activities} {...props} />
      <h2 className="text-5xl font-semibold tracking-tight text-balance sm:text-6xl">Cold noodles for a hot day</h2>
      <ol className="mt-9 border-t">
        {steps.map(({ text, button, busy, go }) => (
          <li key={text} className="flex items-center gap-5 border-b py-4">
            <p className="flex-1 text-lg text-pretty">{text}</p>
            <button type="button" onClick={go} aria-disabled={busy} className="h-11 shrink-0 rounded-full border px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:pointer-events-none aria-disabled:opacity-60">
              {button}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
