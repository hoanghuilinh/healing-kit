import { WeekGrid, type WeekGridProps } from "@/components/ui/week-grid";

const at = (hours: number, minutes = 0) => hours * 60 + minutes;
const [clay, moss, sky, plum] = ["#d9773f", "#5b8c4a", "#3f7fc1", "#9a5bb0"];

export default function WeekGridDemo(props: Partial<WeekGridProps>) {
  return (
    <div className="min-h-svh p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <h2 className="mb-4 text-2xl font-semibold tracking-tight">Studio week</h2>
        <WeekGrid
          days={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((label, i) => ({ label, date: String(8 + i) }))}
          today={1}
          now={at(11, 20)}
          defaultEvents={[
            { id: "kiln", title: "Fire the kiln", day: 0, start: at(9), end: at(12), color: clay },
            { id: "mai", title: "Lunch with Mai", day: 0, start: at(12, 30), end: at(13, 30), color: moss },
            { id: "class", title: "Beginners class", day: 1, start: at(10), end: at(12, 30), color: sky },
            { id: "call", title: "Call the framer", day: 1, start: at(11), end: at(11, 45), color: plum },
            { id: "glaze", title: "Glaze tests", day: 2, start: at(13), end: at(16), color: clay },
            { id: "photos", title: "Photos for the shop", day: 3, start: at(9, 30), end: at(11, 30), color: plum },
            { id: "pack", title: "Pack the orders", day: 3, start: at(14), end: at(15, 30), color: moss },
            { id: "open", title: "Open studio", day: 4, start: at(15), end: at(18, 30), color: sky },
          ]}
          {...props}
        />
      </div>
    </div>
  );
}
