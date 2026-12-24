"use client";

import { LiveBar, LiveHead, Tries } from "./live-bar";
import { ShaderBench } from "./shader-bench";
import { useLiveCode } from "./use-live-code";

/** The bench with the code open to changes. */
export default function StarterBench({ data, children }: Omit<React.ComponentProps<typeof ShaderBench>, "editor">) {
  const live = useLiveCode(data.live!, data.code);
  return (
    <ShaderBench data={data} editor={{ live, Bar: LiveBar, Head: LiveHead, Tries }}>
      {children}
    </ShaderBench>
  );
}
