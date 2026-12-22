import { ScrubChart, type ScrubChartProps } from "@/components/ui/scrub-chart";

// Sample data: ten weeks of loaves sold by a small bakery that opened a second oven in week five.
const start = Date.UTC(2026, 2, 2);
const data = Array.from({ length: 70 }, (_, i) => {
  const day = new Date(start + i * 86_400_000);
  const weekend = [0, 6].includes(day.getUTCDay()) ? 46 : 0;
  const oven = 70 / (1 + Math.exp(-(i - 34) / 4));
  const wobble = Math.sin(i * 2.4) * 9 + Math.sin(i * 0.9) * 7;
  return {
    label: day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
    value: Math.round(112 + i * 0.5 + weekend + oven + wobble),
  };
});

export default function ScrubChartDemo(props: Partial<ScrubChartProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-5 md:p-10">
      <ScrubChart title="Loaves sold a day" data={data} className="max-w-3xl" {...props} />
    </div>
  );
}
