import { ArrowRightIcon, MagnifierIcon, PlusIcon } from "@healing-icons/react";

import { PullNear, type PullNearProps } from "@/components/ui/pull-near";

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export default function PullNearDemo(props: Partial<PullNearProps>) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-12 overflow-clip p-8 text-center">
      <h2 className="max-w-[16ch] text-4xl font-semibold tracking-tight text-balance md:text-5xl">The door is open, more or less</h2>
      <div className="flex flex-wrap items-center justify-center gap-12">
        <PullNear>
          <button type="button" aria-label="Look around" className={`grid size-16 place-items-center rounded-full border bg-background ${focus}`}>
            <MagnifierIcon size={24} data-pull="" />
          </button>
        </PullNear>
        <PullNear {...props}>
          <a href="#in" className={`flex h-20 items-center rounded-full bg-primary px-10 text-xl font-medium text-primary-foreground ${focus}`}>
            <span data-pull="" className="flex items-center gap-3">
              Come in
              <ArrowRightIcon size={24} />
            </span>
          </a>
        </PullNear>
        <PullNear>
          <button type="button" aria-label="Bring somebody" className={`grid size-16 place-items-center rounded-full border bg-background ${focus}`}>
            <PlusIcon size={24} data-pull="" />
          </button>
        </PullNear>
      </div>
    </div>
  );
}
