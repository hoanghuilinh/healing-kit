"use client";

import * as React from "react";

import { useUndoKeys } from "./keys";

/** Turning one knob for a while is one step to undo. */
const PAUSE = 1500;

/** The way back. `now` is how everything stands, as one text. `show` puts an earlier one in its place. */
export function useSteps(now: string, show: (text: string) => void, { ours = () => true }: { /** Whether the undo keys are meant for these steps, when there are others on the page. */ ours?: () => boolean } = {}) {
  const [past, setPast] = React.useState<string[]>([]);
  const [undone, setUndone] = React.useState<string[]>([]);
  const last = React.useRef({ what: "", at: 0 });

  /** Goes ahead of every change. `what` names the change, so that more of the same joins it. A drag has a name of its own, and is one step however long it takes. */
  const mark = (what = "") => {
    const at = performance.now();
    if (!what || what !== last.current.what || (at - last.current.at > PAUSE && !what.startsWith("drag "))) setPast([...past, now].slice(-60));
    last.current = { what, at };
    setUndone([]);
  };
  const step = (from: string[], setFrom: typeof setPast, to: string[], setTo: typeof setPast) => () => {
    if (!from.length) return;
    setFrom(from.slice(0, -1));
    setTo([...to, now]);
    last.current.what = "";
    show(from.at(-1)!);
  };
  const undo = step(past, setPast, undone, setUndone);
  const redo = step(undone, setUndone, past, setPast);

  useUndoKeys({ undo: () => ours() && undo(), redo: () => ours() && redo() });

  return { mark, undo: past.length ? undo : null, redo: undone.length ? redo : null };
}
