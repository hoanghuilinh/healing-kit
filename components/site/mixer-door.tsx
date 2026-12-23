import Link from "next/link";
import { ArrowRightIcon, PlusIcon } from "@healing-icons/react";

import { mixImage } from "@/lib/mixes";
import { cn } from "@/lib/utils";

import { EagerImage } from "./eager-image";
import { shaderPicture } from "./load";

/** The mix that is there when the Mixer opens, one layer after the other. */
const STEPS = [
  ["honey-1", "Hex Grid"],
  ["honey-2", "Spherize"],
  ["honey", "Reflective Plane"],
];

/** Shows in three pictures what stacking shaders does. */
export function MixSteps({ sizes, eager, className }: { sizes: string; eager?: boolean; className?: string }) {
  const Image = eager ? EagerImage : "img";
  return (
    <ol className={cn("grid grid-cols-3", className)}>
      {STEPS.map(([id, layer], i) => (
        <li key={id} className="min-w-0 text-label text-muted-foreground">
          <Image {...shaderPicture(mixImage(id))} sizes={sizes} alt="" width={800} height={600} loading={eager ? "eager" : "lazy"} decoding="async" className="aspect-4/3 w-full rounded-[3px] bg-card object-cover shadow-work" />
          <p className="mt-3 flex gap-1">
            {i > 0 && <PlusIcon size={13} className="mt-[0.2em] shrink-0" />}
            {layer}
          </p>
        </li>
      ))}
    </ol>
  );
}

const arrow = "transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none";

/** The way into the Mixer from the wall of shaders. */
export function MixerDoor({ className }: { className?: string }) {
  return (
    <Link href="/shaders/mix" className={cn("group block rounded-sm outline-offset-8", className)}>
      <MixSteps eager sizes="(min-width: 1024px) 8rem, 33vw" className="gap-x-3 sm:gap-x-4" />
      <span className="mt-2 flex min-h-11 items-center gap-2 text-body font-medium underline-offset-4 group-hover:underline lg:min-h-0">
        Stack your own in the Shader Mixer
        <ArrowRightIcon size={18} className={arrow} />
      </span>
    </Link>
  );
}

/** The same, with more room to explain, for the home page. */
export function MixerRow() {
  return (
    <div className="mt-24 grid items-end gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <div className="max-lg:order-last">
        <h3 className="text-lead font-medium">Stack them like layers</h3>
        <p className="mt-2 max-w-sm text-body text-pretty text-muted-foreground">In the Shader Mixer every effect works on what lies below it. Blend them, tune each one, then take the whole stack home as one component.</p>
        <Link href="/shaders/mix" className="group mt-4 inline-flex min-h-11 items-center gap-2.5 text-lead font-medium underline-offset-4 hover:underline lg:mb-6">
          Open the Mixer
          <ArrowRightIcon size={20} className={arrow} />
        </Link>
      </div>
      <MixSteps sizes="(min-width: 1024px) 20vw, 33vw" className="gap-x-3 sm:gap-x-8" />
    </div>
  );
}
