import { RiverDelta, type RiverDeltaProps } from "@/components/ui/river-delta";

const streams = [
  { from: "Wheat", to: "Country loaf", value: 210 },
  { from: "Wheat", to: "Buns", value: 140 },
  { from: "Wheat", to: "Cake", value: 90 },
  { from: "Rye", to: "Country loaf", value: 60 },
  { from: "Rye", to: "Dark rye", value: 150 },
  { from: "Spelt", to: "Buns", value: 40 },
  { from: "Spelt", to: "Cake", value: 70 },
  { from: "Country loaf", to: "Our shop", value: 130 },
  { from: "Country loaf", to: "Cafés", value: 95 },
  { from: "Country loaf", to: "Market", value: 30 },
  { from: "Country loaf", to: "Given away", value: 15 },
  { from: "Dark rye", to: "Our shop", value: 70 },
  { from: "Dark rye", to: "Cafés", value: 20 },
  { from: "Dark rye", to: "Market", value: 50 },
  { from: "Dark rye", to: "Given away", value: 10 },
  { from: "Buns", to: "Our shop", value: 85 },
  { from: "Buns", to: "Cafés", value: 90 },
  { from: "Buns", to: "Given away", value: 5 },
  { from: "Cake", to: "Our shop", value: 100 },
  { from: "Cake", to: "Market", value: 55 },
  { from: "Cake", to: "Given away", value: 5 },
];

export default function RiverDeltaDemo(props: Partial<RiverDeltaProps>) {
  return (
    <div className="mx-auto flex min-h-svh max-w-5xl flex-col justify-center p-5 sm:p-10">
      <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">Where 760 kilos of flour went</h2>
      <p className="mt-3 mb-8 text-lg text-muted-foreground">One week at the bakery. Pick a flour, a bread or a counter to follow it.</p>
      <RiverDelta label="Flour used in one week, from sack to counter" streams={streams} colors={["#cf8d0c", "#a83e63", "#3f86c9"]} format={(value) => `${value} kg`} {...props} />
    </div>
  );
}
