import { PeckingOrder, type PeckingOrderProps } from "@/components/ui/pecking-order";

const chores = [
  { id: "gate", title: "Fix the garden gate", note: "It drags on the path", size: 3 },
  { id: "garlic", title: "Plant the garlic", note: "Before the ground freezes", size: 2 },
  { id: "roofer", title: "Call the roofer", note: "Ask about the gutter too", size: 1 },
  { id: "fence", title: "Paint the fence", note: "Two coats", size: 5 },
  { id: "knives", title: "Sharpen the knives", note: "And the scissors", size: 1 },
  { id: "photos", title: "Sort the photos", note: "Only last summer, for now", size: 4 },
];

export default function PeckingOrderDemo(props: Partial<PeckingOrderProps>) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] place-items-center p-4 sm:p-6">
      <PeckingOrder defaultItems={chores} heading="Saturday" end="Saturday ends here" className="max-w-lg" {...props} />
    </div>
  );
}
