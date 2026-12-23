"use client";

import * as React from "react";

import type { OwnFile } from "./knobs";

/** A picture the visitor brought. It stays in this tab, and follows them from one shader to the next. */
interface Own {
  picture: OwnFile | null;
  /** Whether it is the one on show, or a sample is. */
  on: boolean;
}
let own: Own = { picture: null, on: false };
const NONE = own;
const listeners = new Set<() => void>();
const change = (next: Own) => {
  own = next;
  listeners.forEach((notify) => notify());
};
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};

export function useOwnPicture() {
  const now = React.useSyncExternalStore(subscribe, () => own, () => NONE);
  return {
    ...now,
    bring: (file: File) => change({ picture: { name: file.name, url: URL.createObjectURL(file) }, on: true }),
    show: (on: boolean) => own.on !== on && change({ ...own, on }),
  };
}

const carries = (data: DataTransfer | null) => Boolean(data && [...data.types].includes("Files"));

/** Takes a file that is dropped anywhere on the page or pasted into it. Says whether one is being carried over the page now. */
export function useDrop(on: boolean, take: (file: File) => void) {
  const [over, setOver] = React.useState(false);
  const got = React.useEffectEvent((data: DataTransfer | null) => {
    const file = [...(data?.files ?? [])].find(({ type }) => type.startsWith("image/"));
    if (file) take(file);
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
