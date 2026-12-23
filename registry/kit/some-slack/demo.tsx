import { SomeSlack, type SomeSlackProps } from "@/components/ui/some-slack";

const tasks = [
  { id: "scrape", name: "Scrape the hull", note: "Tomas", start: "2027-04-05", days: 3, done: true },
  { id: "paint", name: "Wait for the paint", start: "2027-04-05", days: 4 },
  { id: "sand", name: "Sand and fill", note: "Tomas", start: "2027-04-08", days: 3, after: ["scrape"] },
  { id: "primer", name: "Primer", note: "Ines", start: "2027-04-13", days: 1, after: ["sand", "paint"] },
  { id: "coats", name: "Two coats of blue", note: "Ines", start: "2027-04-14", days: 3, after: ["primer"] },
  { id: "rudder", name: "Hang the rudder", note: "Tomas", start: "2027-04-19", days: 1, after: ["coats"] },
  { id: "engine", name: "Service the engine", note: "Bakker", start: "2027-04-08", days: 2 },
  { id: "sail", name: "Mend the mainsail", note: "Ines", start: "2027-04-12", days: 3 },
  { id: "launch", name: "Crane and launch", note: "Everyone", start: "2027-04-20", days: 1, after: ["rudder", "engine", "sail"] },
];

export default function SomeSlackDemo(props: Partial<SomeSlackProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-5xl content-center p-4 md:p-8">
      <SomeSlack tasks={tasks} goal="Afloat" today="2027-04-08" deadline={{ date: "2027-04-28", name: "high tide" }} label="Getting the boat back in the water" {...props} />
    </div>
  );
}
