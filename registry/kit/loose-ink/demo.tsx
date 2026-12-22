import { LooseInk, type LooseInkProps } from "@/components/ui/loose-ink";

export default function LooseInkDemo(props: Partial<LooseInkProps>) {
  return (
    <LooseInk className="flex min-h-svh flex-col justify-end p-7 md:p-12" {...props}>
      <h2 className="text-[clamp(3rem,10vw,8rem)] leading-[0.95] font-semibold tracking-tighter">Bring a brush</h2>
      <p className="mt-5 max-w-md text-lg font-medium">Life drawing on Tuesday nights, above the bakery. We have the ink, the paper and the tea.</p>
    </LooseInk>
  );
}
