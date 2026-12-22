import { UnfoldCard, type UnfoldCardProps } from "@/components/ui/unfold-card";

const stops = [
  { at: "0.0 km", name: "The old lido", text: "Start at the green gate. Cold showers, warm wall.", art: "/art/tide.webp" },
  { at: "1.4 km", name: "Stone stacks", text: "Add one if you like. Do not take one home.", art: "/art/stones.webp" },
  { at: "2.3 km", name: "The blocks", text: "Built in a week by the art school. Climb the red one.", art: "/art/blocks.webp" },
  { at: "3.2 km", name: "Café Mưa", text: "Last bus back leaves from across the road.", art: "/art/cup.webp" },
];

export default function UnfoldCardDemo(props: Partial<UnfoldCardProps>) {
  return (
    <div className="flex min-h-svh justify-center p-5 pt-10">
      <UnfoldCard
        cover={
          <>
            <img src="/art/dunes.webp" alt="" className="aspect-[5/2] w-full object-cover" />
            <div className="p-5">
              <h2 className="text-xl font-semibold tracking-tight">A slow walk by the sea</h2>
              <p className="mt-1 text-sm text-muted-foreground">Four stops, about an hour</p>
            </div>
          </>
        }
        panels={stops.map((stop) => (
          <div key={stop.name} className="flex gap-4 p-5">
            <img src={stop.art} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
            <div>
              <p className="text-sm text-muted-foreground">{stop.at}</p>
              <h3 className="font-semibold">{stop.name}</h3>
              <p className="mt-1 text-sm leading-5.5">{stop.text}</p>
            </div>
          </div>
        ))}
        {...props}
      />
    </div>
  );
}
