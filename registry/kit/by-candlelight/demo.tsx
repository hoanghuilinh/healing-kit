import { ByCandlelight, type ByCandlelightProps } from "@/components/ui/by-candlelight";

export default function ByCandlelightDemo(props: Partial<ByCandlelightProps>) {
  return (
    <ByCandlelight
      className="grid min-h-svh content-center p-6 text-[clamp(3.75rem,13.5cqw,10.5rem)] leading-[0.92] font-semibold tracking-[-0.045em] sm:p-12"
      {...props}
    >
      <div className="mt-8 text-lg leading-7 font-normal tracking-normal sm:mt-10">
        <p className="max-w-[36ch] text-pretty">Every Friday we turn off the lights at Corner Table. Eight tables, one menu, and phones go in the basket by the door.</p>
        <a href="#seat" className="mt-6 inline-flex h-12 items-center rounded-full bg-[#fff0d2] px-6 text-base font-medium text-[#2a1f18] outline-none focus-visible:ring-3 focus-visible:ring-[#ffd9a0] focus-visible:ring-offset-3 focus-visible:ring-offset-[#2a1f18]">
          Save a seat
        </a>
      </div>
    </ByCandlelight>
  );
}
