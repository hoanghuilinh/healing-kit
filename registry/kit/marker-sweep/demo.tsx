import { MarkerSweep, type MarkerSweepProps } from "@/components/ui/marker-sweep";

export default function MarkerSweepDemo(props: Partial<MarkerSweepProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6 md:p-10">
      <blockquote className="max-w-2xl">
        <p className="text-2xl leading-relaxed font-medium text-pretty md:text-3xl md:leading-relaxed">
          We moved the library&rsquo;s opening hours by one hour, and nothing else. By spring, <MarkerSweep {...props}>twice as many people were reading before work</MarkerSweep> than in the ten years we had kept count.
        </p>
        <footer className="mt-6 text-muted-foreground">Mai Phương, head librarian</footer>
      </blockquote>
    </div>
  );
}
