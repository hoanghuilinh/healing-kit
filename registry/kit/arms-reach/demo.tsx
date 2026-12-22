"use client";

import * as React from "react";
import { AlarmClockIcon, CameraIcon, MicrophoneIcon, NoteIcon } from "@healing-icons/react";

import { ArmsReach, type ArmsReachProps } from "@/components/ui/arms-reach";

const kinds = [
  { id: "note", label: "Note", icon: <NoteIcon size={21} />, title: "New note", text: "What did you see?" },
  { id: "photo", label: "Photo", icon: <CameraIcon size={21} />, title: "New photo", text: "Waiting for the camera" },
  { id: "voice", label: "Voice note", icon: <MicrophoneIcon size={21} />, title: "New voice note", text: "Listening" },
  { id: "remind", label: "Reminder", icon: <AlarmClockIcon size={21} />, title: "New reminder", text: "When should it ring?" },
];

export default function ArmsReachDemo(props: Partial<ArmsReachProps>) {
  const [notes, setNotes] = React.useState([
    { id: 1, kind: "note", title: "Tomatoes, second row", text: "Tie them up before the weekend. The left one has a friend." },
    { id: 2, kind: "photo", title: "Whatever this is", text: "Came up by the fence. Leaves like a hand." },
    { id: 3, kind: "remind", title: "Water the figs", text: "Sunday, before it gets hot" },
  ]);
  const add = (id: string) => {
    const { title, text } = kinds.find((one) => one.id === id)!;
    setNotes((all) => [{ id: Date.now(), kind: id, title, text }, ...all].slice(0, 5));
  };

  return (
    <div className="mx-auto flex h-svh max-w-md flex-col px-5 pt-10">
      <h2 className="text-3xl font-semibold tracking-tight">Garden notes</h2>
      <ul aria-live="polite" className="mt-6 space-y-2.5">
        {notes.map((note) => (
          <li key={note.id} className="flex gap-4 rounded-2xl bg-secondary p-4 text-secondary-foreground transition-[opacity,translate] duration-400 ease-out motion-reduce:transition-none starting:-translate-y-4 starting:opacity-0">
            <span className="shrink-0 pt-0.5">{kinds.find((one) => one.id === note.kind)!.icon}</span>
            <div className="min-w-0">
              <p className="font-medium">{note.title}</p>
              <p className="text-secondary-foreground/75">{note.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="fixed right-5 bottom-5 sm:right-[max(1.25rem,calc(50%-13rem))]">
        <ArmsReach actions={kinds} label="Add to your notes" onSelect={add} {...props} />
      </div>
    </div>
  );
}
