import type { Metadata } from "next";
import Link from "next/link";

import { Mixer } from "@/components/site/mixer";
import { share } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Shader Mixer: stack WebGPU shaders like layers",
  description: "Stack shaders like the layers of a design tool, tune each one, see the result live, then take it home as one React component. Free, no account.",
  ...share("/shaders/mix", "mixer", "A honeycomb that turns into a mirrored ball, one shader at a time"),
};

export default function MixPage() {
  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 pb-32 md:px-10 lg:pt-8">
      <Mixer>
        <Link href="/shaders" className="inline-flex min-h-11 items-center text-label text-muted-foreground underline-offset-4 hover:text-foreground hover:underline lg:min-h-0">Shaders</Link>
        <h1 className="text-title font-medium">Shader Mixer</h1>
        <p className="mt-2 text-body text-pretty text-muted-foreground">Stack shaders like layers in a design tool. Every effect works on what lies below it.</p>
      </Mixer>
    </main>
  );
}
