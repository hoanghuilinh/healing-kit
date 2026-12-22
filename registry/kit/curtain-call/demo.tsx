import { CurtainCall, type CurtainCallProps } from "@/components/ui/curtain-call";

export default function CurtainCallDemo(props: Partial<CurtainCallProps>) {
  return (
    <CurtainCall className="flex min-h-svh flex-col justify-end p-6 md:p-14" {...props}>
      <h2 className="max-w-[12ch] text-[clamp(2.5rem,8vw,6rem)] leading-[0.95] font-semibold tracking-[-0.045em]">Nobody sold tickets for this</h2>
    </CurtainCall>
  );
}
