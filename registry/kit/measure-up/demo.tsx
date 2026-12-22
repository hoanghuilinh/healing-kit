import { MeasureUp, type MeasureUpProps } from "@/components/ui/measure-up";

const bars = [
  { label: "Early swim", value: 46 },
  { label: "Rowing", value: 31 },
  { label: "Slow yoga", value: 68 },
  { label: "Climbing wall", value: 52 },
  { label: "Chess, outside", value: 19 },
  { label: "Night run", value: 40 },
];

export default function MeasureUpDemo(props: Partial<MeasureUpProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <h2 className="px-2 text-2xl font-semibold tracking-tight">Who came this week</h2>
        <p className="mt-1 mb-6 px-2 text-muted-foreground">Press one to hold the others against it.</p>
        <MeasureUp bars={bars} label="People in each class" defaultAgainst="Climbing wall" {...props} />
      </div>
    </div>
  );
}
