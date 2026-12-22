import { SideBySide, type SideBySideProps } from "@/components/ui/side-by-side";

const plans = [
  { name: "Shelf", note: "£9 a month", href: "#shelf", action: "Take a shelf" },
  { name: "Bench", note: "£48 a month", href: "#bench", action: "Take a bench" },
  { name: "Corner", note: "£120 a month", href: "#corner", action: "Take a corner" },
];

const groups = [
  {
    title: "Making",
    rows: [
      { label: "Open hours", values: ["Weekends", "Every day", "Any time"] },
      { label: "Your own place", hint: "Nobody moves your things.", values: [false, true, true] },
      { label: "Wheels", values: ["Book one", "Book one", "One of your own"] },
      { label: "Hand tools", values: [true, true, true] },
    ],
  },
  {
    title: "Firing",
    rows: [
      { label: "Kiln space", hint: "One shelf holds about twelve mugs.", values: ["Half a shelf", "Two shelves", "A whole kiln"] },
      { label: "House glazes", values: [true, true, true] },
      { label: "Your own glazes", values: [false, false, true] },
    ],
  },
  {
    title: "Everybody gets",
    rows: [
      { label: "Clay at cost", values: [true, true, true] },
      { label: "Tea", values: [true, true, true] },
      { label: "Leave any month", values: [true, true, true] },
    ],
  },
];

export default function SideBySideDemo(props: Partial<SideBySideProps>) {
  return (
    <div className="mx-auto min-h-svh w-full max-w-5xl px-5 py-14 md:px-10">
      <SideBySide title="How much room do you need?" plans={plans} groups={groups} {...props} />
    </div>
  );
}
