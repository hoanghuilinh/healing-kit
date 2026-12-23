import { PoolLight, type PoolLightProps } from "@/components/ui/pool-light";

export default function PoolLightDemo(props: Partial<PoolLightProps>) {
  return (
    <PoolLight className="flex min-h-svh flex-col justify-end p-6 md:p-14" {...props}>
      <h2 className="max-w-[10ch] text-[clamp(2.75rem,7.5vw,6rem)] leading-[0.95] font-semibold tracking-[-0.045em]">The pool opens at seven</h2>
      <p className="mt-5 max-w-[34ch] text-lg leading-7 font-medium">Six lanes, no music. Come early, and the sun is still on the floor.</p>
    </PoolLight>
  );
}
