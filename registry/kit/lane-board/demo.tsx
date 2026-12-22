import { LaneBoard, type Lane, type LaneCard, type LaneBoardProps } from "@/components/ui/lane-board";

const lanes: Lane[] = [
  { id: "ideas", title: "Ideas" },
  { id: "oven", title: "In the oven", limit: 3 },
  { id: "shelf", title: "On the shelf" },
];

const cards: LaneCard[] = [
  { id: "1", lane: "ideas", title: "Black sesame loaf", note: "Try it with less sugar." },
  { id: "2", lane: "ideas", title: "Tet gift box" },
  { id: "3", lane: "ideas", title: "Rye crackers", note: "Hạnh has a recipe from Tartu." },
  { id: "4", lane: "oven", title: "Pandan croissant", note: "Fourth test, still too green." },
  { id: "5", lane: "oven", title: "Overnight focaccia" },
  { id: "6", lane: "shelf", title: "Country sourdough", note: "120 a day." },
  { id: "7", lane: "shelf", title: "Cardamom buns" },
];

export default function LaneBoardDemo(props: Partial<LaneBoardProps>) {
  return (
    <div className="flex min-h-svh items-start justify-center p-4 pt-[9svh] md:p-10 md:pt-[11svh]">
      <div className="w-full max-w-4xl">
        <h2 className="mb-5 px-1 text-2xl font-semibold tracking-tight">New at the bakery</h2>
        <LaneBoard aria-label="New at the bakery" lanes={lanes} defaultCards={cards} {...props} />
      </div>
    </div>
  );
}
