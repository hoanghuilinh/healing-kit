import { LetterSwap, type LetterSwapProps } from "@/components/ui/letter-swap";

export default function LetterSwapDemo(props: Partial<LetterSwapProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <h2 className="w-full max-w-2xl text-5xl font-semibold tracking-tight md:text-7xl">
        Open for <br />
        <LetterSwap words={["breakfast", "coffee", "a late toast", "one more song"]} className="text-[#c8401a] dark:text-[#ff9566]" {...props} />
      </h2>
    </div>
  );
}
