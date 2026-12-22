"use client";

import * as React from "react";

import { DotsLeft, type DotsLeftProps } from "@/components/ui/dots-left";

// The demo starts when the page opens. On your site, `until` is a real date.
let opened = 0;
const never = () => () => {};

export default function DotsLeftDemo(props: Partial<DotsLeftProps>) {
  const start = React.useSyncExternalStore(
    never,
    () => (opened ||= Date.now()),
    () => 0,
  );
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-md">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">Seeded rye, second batch</h2>
        <DotsLeft from={start - 95_000} until={start && start + 145_000} label="Out of the oven in" done="Bread is ready" {...props} />
      </div>
    </div>
  );
}
