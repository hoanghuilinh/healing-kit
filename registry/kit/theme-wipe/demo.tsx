"use client";

import { ThemeWipe, type ThemeWipeProps } from "@/components/ui/theme-wipe";

export default function ThemeWipeDemo(props: Partial<ThemeWipeProps>) {
  return (
    <div className="flex min-h-svh flex-col bg-background p-5 text-foreground md:p-8">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between">
        <span className="font-semibold">Night reader</span>
        <ThemeWipe {...props} />
      </header>
      <article className="mx-auto mt-10 w-full max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight text-balance">How swifts sleep in the air</h2>
        <p className="mt-3 max-w-prose leading-7 text-pretty text-muted-foreground">A swift can stay up for ten months. At dusk it climbs to about two thousand meters, then glides down slowly with half of its brain at rest.</p>
        <img src="/art/night.webp" alt="" className="mt-7 aspect-[2/1] w-full rounded-2xl object-cover" />
      </article>
    </div>
  );
}
