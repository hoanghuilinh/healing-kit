import { HeatCalendar, type HeatCalendarProps } from "@/components/ui/heat-calendar";

// A year of practice: steady in spring, a break in August, and a push before the recital.
const end = "2026-12-20";
const minutes: Record<string, number> = {};
for (let back = 0; back < 371; back++) {
  const day = new Date(Date.parse(end) - back * 86_400_000);
  const noise = Math.abs(Math.sin(back * 12.9898) * 43758.5453) % 1;
  const month = day.getUTCMonth();
  const season = month === 7 ? 0.12 : month >= 9 ? 1 : 0.62;
  const weekend = day.getUTCDay() % 6 === 0 ? 1.3 : 0.9;
  minutes[day.toISOString().slice(0, 10)] = noise < 0.28 ? 0 : Math.round((noise * 80 * season * weekend) / 5) * 5;
}

export default function HeatCalendarDemo(props: Partial<HeatCalendarProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-5 md:p-10">
      <div className="w-full max-w-[60rem]">
        <h2 className="text-2xl font-semibold tracking-tight">A year at the piano</h2>
        <p className="mt-1 mb-8 text-muted-foreground">Minutes of practice, up to the winter recital.</p>
        <HeatCalendar data={minutes} end={end} describe={(value) => (value ? `${value} minutes` : "A day off")} aria-label="Minutes of practice by day" {...props} />
      </div>
    </div>
  );
}
