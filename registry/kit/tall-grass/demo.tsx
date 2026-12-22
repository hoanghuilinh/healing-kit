import { TallGrass, type TallGrassProps } from "@/components/ui/tall-grass";

export default function TallGrassDemo(props: Partial<TallGrassProps>) {
  return (
    <TallGrass className="min-h-svh p-7 text-[#1d2a33] md:p-14" {...props}>
      <h2 className="max-w-lg text-5xl font-semibold tracking-tight text-balance md:text-6xl">The slow road through Mộc Châu</h2>
      <p className="mt-4 max-w-sm text-lg leading-7">Four days on foot. Nobody is waiting at the other end, so take five.</p>
    </TallGrass>
  );
}
