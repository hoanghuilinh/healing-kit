import { StrongSuit, type StrongSuitProps } from "@/components/ui/strong-suit";

const traits = ["Sweet", "Fruity", "Floral", "Bright", "Bitter", "Body", "Finish"];
const things = [
  { name: "Low Road", values: [6, 9, 7, 8, 2, 3, 5] },
  { name: "Old Ferry", values: [7, 3, 2, 4, 6, 9, 8] },
];

export default function StrongSuitDemo(props: Partial<StrongSuitProps>) {
  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,1fr)] content-center p-5">
      <StrongSuit heading="Two coffees, one morning" traits={traits} things={things} className="mx-auto w-full max-w-lg" {...props} />
    </div>
  );
}
