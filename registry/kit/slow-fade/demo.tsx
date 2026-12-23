"use client";

import { SlowFade, type SlowFadeProps } from "@/components/ui/slow-fade";

export default function SlowFadeDemo(props: Partial<SlowFadeProps>) {
  return (
    <div className="grid min-h-dvh w-full place-items-center p-4">
      <SlowFade
        defaultValue={{
          stops: [
            { color: "#ffb45e", at: 0, around: true },
            { color: "#2d62c4", at: 72 },
            { color: "#111b3d", at: 100 },
          ],
          soft: 0.4,
        }}
        {...props}
      />
    </div>
  );
}
