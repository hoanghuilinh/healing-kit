import { RoundHere, type RoundHerePlace, type RoundHereProps } from "@/components/ui/round-here";

const places: RoundHerePlace[] = [
  { name: "Station Arch", at: [41.14541, -8.60853], address: "Under the third arch, next to the bike racks", hours: ["6:30", "21:00"], phone: "+351 555 0141" },
  { name: "Mill Lane", at: [41.14766, -8.60817], address: "12 Mill Lane, across from the school", hours: ["7:00", "18:00"], phone: "+351 555 0142" },
  { name: "Upper Market", at: [41.14971, -8.61273], address: "Stall 9, in the row with the flowers", hours: [null, ["7:00", "14:00"], ["7:00", "14:00"], ["7:00", "14:00"], ["7:00", "14:00"], ["7:00", "16:00"], ["7:00", "16:00"]] },
  { name: "Cable Street", at: [41.14142, -8.60656], address: "41 Cable Street, at the lower stop", hours: ["8:00", "19:00"], phone: "+351 555 0144" },
  { name: "Quay 4", at: [41.1403, -8.61329], address: "The green door behind the ferry office", hours: ["5:00", "13:00"], phone: "+351 555 0145" },
  { name: "Orchard Steps", at: [41.14853, -8.60157], address: "Halfway up, on the left", hours: ["8:00", "18:30"] },
  { name: "Tram Depot", at: [41.14532, -8.62104], address: "Inside the old hall, by track 2", hours: ["10:00", "23:00"], phone: "+351 555 0147" },
];

export default function RoundHereDemo(props: Partial<RoundHereProps>) {
  return (
    <div className="min-h-svh p-5 sm:p-8 lg:pt-12">
      <RoundHere heading="Where we bake" places={places} from={{ name: "Central Station", at: [41.1456, -8.6103] }} timeZone="Europe/Lisbon" className="mx-auto w-full max-w-5xl" {...props} />
    </div>
  );
}
