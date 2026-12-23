import { LooseLetters, type LooseLettersProps } from "@/components/ui/loose-letters";

export default function LooseLettersDemo(props: Partial<LooseLettersProps>) {
  return (
    <div className="min-h-svh p-3">
      <LooseLetters
        className="flex h-[calc(100svh-1.5rem)] items-start rounded-3xl bg-[#ffd24a] p-6 pt-20 text-[clamp(3rem,11vw,8.5rem)] leading-[0.95] font-extrabold tracking-tighter text-[#1d1300] sm:p-10 sm:pt-20 [&_button]:border-black/25 [&_button]:bg-transparent [&_button]:hover:border-black/70 [&_button]:tracking-normal"
        {...props}
      >
        We are still putting this up
      </LooseLetters>
    </div>
  );
}
