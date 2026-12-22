import { ChatBubbleIcon, CheckIcon, ImageIcon, PenIcon } from "@healing-icons/react";

import { DayLog, type DayLogProps } from "@/components/ui/day-log";

const events = [
  { id: "a", at: "2026-06-12T16:42:00Z", who: "Ines", did: "marked the kitchen as done", icon: <CheckIcon size={18} /> },
  { id: "b", at: "2026-06-12T16:38:00Z", who: "Ines", did: "added a photo of the sink", fold: "photos", icon: <ImageIcon size={18} /> },
  { id: "c", at: "2026-06-12T16:31:00Z", who: "Ines", did: "added a photo of the new tiles", fold: "photos" },
  { id: "d", at: "2026-06-12T15:58:00Z", who: "Ines", did: "added a photo of the old tiles", fold: "photos" },
  { id: "e", at: "2026-06-12T14:20:00Z", who: "Ines", did: "added a photo of the wall", fold: "photos" },
  {
    id: "f",
    at: "2026-06-12T08:05:00Z",
    who: "Marek",
    did: "left a message",
    icon: <ChatBubbleIcon size={18} />,
    detail: <p className="rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-pretty">The tiles came in green, not blue. Honestly they look better. Shall we keep them?</p>,
  },
  { id: "g", at: "2026-06-11T17:15:00Z", who: "Ines", did: "moved the painters to Thursday", icon: <PenIcon size={18} /> },
  { id: "h", at: "2026-06-05T09:30:00Z", who: "Marek", did: "ordered eleven boxes of tiles" },
];

export default function DayLogDemo(props: Partial<DayLogProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center px-6 py-10">
      <div className="w-full max-w-md">
        <h2 className="mb-5 pl-14 text-2xl font-semibold tracking-tight">The new kitchen</h2>
        <DayLog events={events} now="2026-06-12T18:00:00Z" timeZone="UTC" {...props} />
      </div>
    </div>
  );
}
