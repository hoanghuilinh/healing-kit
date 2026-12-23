"use client";

import * as React from "react";

import { inMix, readMix } from "@/lib/mix";
import { writeMix, type Mix } from "@/lib/mix-link";
import { MIXES } from "@/lib/mixes";

import { useUrl } from "./use-url";

/** Turning one knob for a while is one step to undo. */
const PAUSE = 1500;
const typing = (target: EventTarget | null) => target instanceof Element && target.matches("textarea, select, input:not([type=range], [type=color], [type=file])");

/** The mix lives in the address of the page, so a link to it is always at hand. The steps back to it live here. */
export function useMix() {
  const [params, patch] = useUrl();
  const text = params.has("mix") ? new URLSearchParams([...params].filter(([key]) => inMix(key))).toString() : MIXES[0].mix;
  const mix = React.useMemo(() => readMix(new URLSearchParams(text)), [text]);
  const [past, setPast] = React.useState<string[]>([]);
  const [undone, setUndone] = React.useState<string[]>([]);
  const last = React.useRef({ what: "", at: 0 });

  const show = (next: string) => patch({ ...Object.fromEntries([...params.keys()].filter(inMix).map((key) => [key, null])), ...Object.fromEntries(new URLSearchParams(next)) });
  /** `what` names the change, so that more of the same joins it. */
  const put = (next: Partial<Mix>, what = "") => {
    const now = performance.now();
    if (!what || what !== last.current.what || now - last.current.at > PAUSE) setPast([...past, text].slice(-60));
    last.current = { what, at: now };
    setUndone([]);
    show(writeMix({ ...mix, ...next }).toString());
  };
  const step = (from: string[], setFrom: typeof setPast, to: string[], setTo: typeof setPast) => () => {
    if (!from.length) return;
    setFrom(from.slice(0, -1));
    setTo([...to, text]);
    last.current.what = "";
    show(from.at(-1)!);
  };
  const undo = step(past, setPast, undone, setUndone);
  const redo = step(undone, setUndone, past, setPast);

  const press = React.useEffectEvent((event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || typing(event.target)) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    if (key === "y" || event.shiftKey) redo();
    else undo();
  });
  React.useEffect(() => {
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  return { params, patch, mix, put, undo: past.length ? undo : null, redo: undone.length ? redo : null };
}
