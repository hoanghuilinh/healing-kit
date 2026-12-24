"use client";

import * as React from "react";

import { resolve, type Control, type Shape, type Value } from "@/lib/controls";
import { whyNot } from "@/lib/model-file";
import { fileOf } from "@/lib/shapes";

export interface OwnFile {
  name: string;
  url: string;
}
/** What a visitor can bring: a picture, a logo as SVG, a 3D model, a video. */
export type What = "picture" | "logo" | "model" | "video";
/** It stays in this tab, never leaves their browser, and follows them from one shader to the next. */
interface Own {
  files: Partial<Record<What, OwnFile>>;
  /** Whether theirs is the one on show, or a sample is. */
  on: Partial<Record<What, boolean>>;
  /** Why the last one could not be used. */
  trouble: string | null;
}
let own: Own = { files: {}, on: {}, trouble: null };
const NONE = own;
const listeners = new Set<() => void>();
const change = (next: Partial<Own>) => {
  own = { ...own, ...next };
  listeners.forEach((notify) => notify());
};
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};
const show = (what: What, on: boolean) => Boolean(own.on[what]) !== on && change({ on: { ...own.on, [what]: on } });
/** Takes a file in, and says whether it can be used. A 3D model is looked into first, or it would not show up and nobody would know why. */
async function bring(what: What, file: File) {
  const trouble = what === "model" ? await whyNot(file) : null;
  change(trouble ? { trouble } : { files: { ...own.files, [what]: { name: file.name, url: URL.createObjectURL(file) } }, on: { ...own.on, [what]: true }, trouble: null });
  return !trouble;
}
const forget = () => change({ trouble: null });
const NAMES: Record<What, string> = { picture: "a picture", logo: "an SVG", model: "a 3D model", video: "a video" };
/** Says that this shader has no use for the file, and what it would take instead. */
const refuse = (title: string, what: What, takes: What[]) => change({ trouble: `${title} cannot use ${NAMES[what]}. Bring ${takes.map((one) => NAMES[one]).join(" or ")} instead.` });

export const useOwnFiles = () => ({ ...React.useSyncExternalStore(subscribe, () => own, () => NONE), bring, show, forget, refuse });

/** What goes to the shader, with the file of the visitor in the place of the sample. */
export function real(files: Own["files"], control: Control, value: Value): unknown {
  if (value === "own" && (control.type === "picture" || control.type === "video")) return files[control.type]?.url ?? resolve(control, value);
  const from = control.type === "shape" ? fileOf(value as Shape) : undefined;
  const file = from && files[from.what];
  return file ? { ...(value as Shape), [from.key]: file.url } : resolve(control, value);
}

const whatIs = ({ name, type }: File): What | null => (/\.gl(b|tf)$/i.test(name) ? "model" : type === "image/svg+xml" ? "logo" : type.startsWith("image/") ? "picture" : type.startsWith("video/") ? "video" : null);
const carries = (data: DataTransfer | null) => Boolean(data && [...data.types].includes("Files"));

/** Takes a file that is dropped anywhere on the page or pasted into it. Says whether one is being carried over the page now. */
export function useDrop(on: boolean, take: (file: File, what: What) => void) {
  const [over, setOver] = React.useState(false);
  const got = React.useEffectEvent((data: DataTransfer | null) => {
    const file = [...(data?.files ?? [])].find(whatIs);
    if (file) take(file, whatIs(file)!);
    return Boolean(file);
  });
  React.useEffect(() => {
    if (!on) return;
    let depth = 0;
    const move = (event: DragEvent) => {
      if (!carries(event.dataTransfer)) return;
      event.preventDefault();
      if (event.type === "dragenter") depth++;
      if (event.type === "dragleave") depth--;
      if (event.type !== "dragover") setOver(depth > 0);
    };
    const drop = (event: DragEvent) => {
      if (!carries(event.dataTransfer)) return;
      event.preventDefault();
      depth = 0;
      setOver(false);
      got(event.dataTransfer);
    };
    const paste = (event: ClipboardEvent) => got(event.clipboardData) && event.preventDefault();
    const moves = ["dragenter", "dragover", "dragleave"] as const;
    moves.forEach((type) => window.addEventListener(type, move));
    window.addEventListener("drop", drop);
    window.addEventListener("paste", paste);
    return () => {
      moves.forEach((type) => window.removeEventListener(type, move));
      window.removeEventListener("drop", drop);
      window.removeEventListener("paste", paste);
    };
  }, [on]);
  return over;
}
