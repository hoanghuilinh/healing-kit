import { MovingBoxes, type MovingBoxesProps } from "@/components/ui/moving-boxes";

const year = [
  { name: "Asleep", parts: [{ name: "Nights", value: 2590 }, { name: "Naps", value: 185 }] },
  { name: "Work", parts: [{ name: "Making things", value: 720 }, { name: "Meetings", value: 410 }, { name: "Messages", value: 380 }, { name: "Waiting for things", value: 280 }] },
  { name: "Home", parts: [{ name: "Eating", value: 420 }, { name: "Cooking", value: 330 }, { name: "Cleaning", value: 240 }, { name: "Fixing", value: 120 }, { name: "Plants", value: 110 }, { name: "Laundry", value: 90 }] },
  { name: "People", parts: [{ name: "Family", value: 480 }, { name: "Friends", value: 410 }, { name: "Phone calls", value: 130 }, { name: "Neighbors", value: 100 }] },
  { name: "Screens", parts: [{ name: "Films", value: 460 }, { name: "Scrolling", value: 330 }, { name: "Games", value: 115 }] },
  { name: "Outside", parts: [{ name: "Trains", value: 250 }, { name: "Walks", value: 170 }, { name: "The library", value: 170 }, { name: "The bike", value: 100 }, { name: "Running", value: 95 }, { name: "Swimming", value: 75 }] },
];

export default function MovingBoxesDemo(props: Partial<MovingBoxesProps>) {
  return (
    <div className="mx-auto grid min-h-svh w-full max-w-5xl content-center px-5 py-8 sm:px-8">
      <MovingBoxes title="Where a year goes" boxes={year} format={(hours) => `${hours.toLocaleString("en-US")} hours`} {...props} />
    </div>
  );
}
