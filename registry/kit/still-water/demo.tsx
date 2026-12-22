import { StillWater, type StillWaterProps } from "@/components/ui/still-water";

export default function StillWaterDemo(props: Partial<StillWaterProps>) {
  return (
    <StillWater className="flex min-h-svh flex-col justify-end p-6 text-white md:p-14" {...props}>
      <h2 className="max-w-[12ch] text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.04em]">The lake is open until dark</h2>
      <p className="mt-5 max-w-[36ch] text-lg leading-7">Boats go out at six. Bring something warm for the way back.</p>
    </StillWater>
  );
}
