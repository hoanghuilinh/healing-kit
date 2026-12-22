import { ArrowRightIcon } from "@healing-icons/react";

import { ContourLines, type ContourLinesProps } from "@/components/ui/contour-lines";

export default function ContourLinesDemo(props: Partial<ContourLinesProps>) {
  return (
    <ContourLines className="flex min-h-svh items-end p-7 md:p-14" {...props}>
      <div className="max-w-xl rounded-3xl bg-background p-4 shadow-[0_0_40px_32px_var(--background)]">
        <h2 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">Four huts, one ridge, no phone signal</h2>
        <p className="mt-4 text-lg text-muted-foreground">A guided walk across the Hoàng Liên range. Six people at most, every October.</p>
        <button type="button" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          See the route <ArrowRightIcon size={18} />
        </button>
      </div>
    </ContourLines>
  );
}
