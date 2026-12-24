"use client";

import * as React from "react";

/** Whether the keys belong to a field somebody is typing in, which has an undo of its own. */
const typing = (target: EventTarget | null) => target instanceof Element && target.matches("textarea, select, input:not([type=range], [type=color], [type=file])");

/** What an undo or redo shortcut asks for, on any system. */
export function stepOf(event: { metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; key: string }) {
  const key = event.key.toLowerCase();
  if (!(event.metaKey || event.ctrlKey) || event.altKey || (key !== "z" && key !== "y")) return null;
  return key === "y" || event.shiftKey ? "redo" : "undo";
}

/** The undo keys, wherever on the page the focus is, except in a field. */
export function useUndoKeys(steps: { undo: () => void; redo: () => void }, on = true) {
  const press = React.useEffectEvent((event: KeyboardEvent) => {
    const step = typing(event.target) ? null : stepOf(event);
    if (!step) return;
    event.preventDefault();
    steps[step]();
  });
  React.useEffect(() => {
    if (!on) return;
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [on]);
}
