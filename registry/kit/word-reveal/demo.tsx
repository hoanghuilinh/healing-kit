import { WordReveal, type WordRevealProps } from "@/components/ui/word-reveal";

export default function WordRevealDemo(props: Partial<WordRevealProps>) {
  return (
    <div className="mx-auto flex min-h-svh max-w-3xl items-center p-8">
      <WordReveal as="h2" className="text-3xl leading-tight font-medium tracking-tight md:text-5xl" {...props}>
        Good tools disappear. You reach for them, the work moves, and an hour later you notice the light has changed.
      </WordReveal>
    </div>
  );
}
