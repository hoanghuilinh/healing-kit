"use client";

import * as React from "react";

let answer: boolean | undefined;
let asked: Promise<void> | undefined;
const ask = () =>
  (asked ??= Promise.resolve((navigator as Partial<Navigator>).gpu?.requestAdapter({ powerPreference: "high-performance" })).then(
    (adapter) => void (answer = Boolean(adapter)),
    () => void (answer = false),
  ));

/** Whether this browser can draw with WebGPU, or undefined until it has said so. The engine is a large thing to fetch only to hear that it cannot run. */
export function useGpu(wanted = true) {
  const subscribe = React.useCallback(
    (notify: () => void) => {
      if (wanted) void ask().then(notify);
      return () => {};
    },
    [wanted],
  );
  return React.useSyncExternalStore(subscribe, () => answer, () => undefined);
}
