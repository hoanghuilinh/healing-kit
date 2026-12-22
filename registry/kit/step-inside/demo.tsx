import { ArrowRightIcon } from "@healing-icons/react";

import { StepInside, type StepInsideProps } from "@/components/ui/step-inside";

export default function StepInsideDemo(props: Partial<StepInsideProps>) {
  return (
    <StepInside
      line={[
        "We walk from the",
        { src: "/art/tide.webp", alt: "the sea at first light", position: "60% 50%" },
        "sea, over the",
        { src: "/art/dunes.webp", alt: "the red dunes", position: "50% 60%" },
        "dunes, and sleep under",
        { src: "/art/meadow.webp", alt: "the night sky", position: "78% 8%" },
        "nothing",
      ]}
      className="flex min-h-svh flex-col items-center justify-center px-6 py-20 text-center"
      {...props}
    >
      <p className="mt-8 max-w-[44ch] text-lg text-pretty">Five days, eight people, one guide who has done it forty times and still gets lost on purpose.</p>
      <a href="#dates" className="mt-8 inline-flex h-13 items-center gap-2.5 rounded-full bg-primary px-7 font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2">
        See the dates
        <ArrowRightIcon size={20} />
      </a>
    </StepInside>
  );
}
