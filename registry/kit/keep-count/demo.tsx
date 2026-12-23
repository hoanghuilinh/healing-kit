import { KeepCount, type KeepCountProps } from "@/components/ui/keep-count";

const stats = [
  { value: 1248, label: "bikes fixed", tale: { at: 1000, text: "Number 1,000 was a unicycle." } },
  { value: 312, label: "flat tires, most of them in March" },
  { value: 46, label: "first bikes for someone small" },
  { value: 3, label: "people in the shop" },
];

export default function KeepCountDemo(props: Partial<KeepCountProps>) {
  return (
    <div className="mx-auto grid min-h-dvh max-w-5xl grid-cols-[minmax(0,1fr)] items-center px-4 py-10 sm:px-8">
      <KeepCount heading="A year at the bike shop" stats={stats} {...props} />
    </div>
  );
}
