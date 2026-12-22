import { LongExposure, type LongExposureProps } from "@/components/ui/long-exposure";

export default function LongExposureDemo(props: Partial<LongExposureProps>) {
  return (
    <LongExposure className="flex min-h-svh flex-col p-6 text-white md:p-14" {...props}>
      <h2 className="max-w-[11ch] text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.04em]">Stay up with the sky</h2>
      <p className="mt-5 max-w-[30ch] text-lg leading-7 [text-shadow:0_0_10px_#0a1433,0_0_4px_#0a1433]">Press and hold anywhere to leave the shutter open.</p>
    </LongExposure>
  );
}
