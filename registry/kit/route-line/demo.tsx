import { RouteLine, type RouteLineProps } from "@/components/ui/route-line";

const stops = [
  { note: "Friday, 21:15", title: "Leave after dinner", text: "The night train has four berths to a room. Take the lower one if you like to watch the towns go by.", visual: <img src="/art/night.webp" alt="City windows lit at night" /> },
  { note: "Saturday, 6:40", title: "Wake up in the hills", text: "Phúc meets you with a flask of ginger tea. The first hour is a climb, so eat something.", visual: <img src="/art/ridges.webp" alt="Layers of hills in morning mist" /> },
  { note: "Saturday, 14:00", title: "Swim, then do nothing", text: "The path drops to a small beach. There is one hammock and a man who sells grilled corn.", visual: <img src="/art/tide.webp" alt="Low sun over a calm sea" /> },
  { note: "Sunday, 10:30", title: "One last coffee", text: "The bus stops outside the café. The driver has a cup too, so nobody has ever missed it.", visual: <img src="/art/cup.webp" alt="A white cup of coffee on an orange saucer" /> },
];

export default function RouteLineDemo(props: Partial<RouteLineProps>) {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14 pb-[36svh] md:px-10 md:pt-20">
      <h2 className="mx-auto mb-16 max-w-xl text-4xl font-semibold tracking-tighter text-balance md:mb-24 md:text-center md:text-6xl">A weekend with no plans in it</h2>
      <RouteLine stops={stops} {...props} />
    </div>
  );
}
