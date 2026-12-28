"use client";

import * as React from "react";

import { inMix, readMix } from "@/lib/mix";
import { writeMix, type Mix } from "@/lib/mix-link";
import { MIXES } from "@/lib/mixes";

import { useSteps } from "./use-steps";
import { useUrl } from "./use-url";

/** The mix lives in the address of the page, so a link to it is always at hand. */
export function useMix() {
  const [params, patch] = useUrl();
  const text = params.has("mix") ? new URLSearchParams([...params].filter(([key]) => inMix(key))).toString() : MIXES[0].mix;
  const mix = React.useMemo(() => readMix(new URLSearchParams(text)), [text]);

  const show = (next: string) => patch({ ...Object.fromEntries([...params.keys()].filter(inMix).map((key) => [key, null])), ...Object.fromEntries(new URLSearchParams(next)) });
  const { mark, undo, redo } = useSteps(text, show);
  const put = (next: Partial<Mix>, what?: string) => {
    mark(what);
    show(writeMix({ ...mix, ...next }).toString());
  };

  return { params, patch, mix, put, undo, redo };
}
